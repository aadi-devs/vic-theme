<?php
/*
 * Vic Theme – SFTP importer (client API).
 * POST /api/client/extensions/victheme/sftp/list  – walk a remote folder
 * POST /api/client/extensions/victheme/sftp/copy  – copy one remote file into the server
 * Credentials are used for the request only and never stored.
 */

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Pterodactyl\Models\Server;
use Pterodactyl\Models\Permission;
use Pterodactyl\Repositories\Wings\DaemonFileRepository;
use phpseclib3\Net\SFTP;

if (!function_exists('vicSftpServer')) {
    function vicSftpServer(Request $request): Server
    {
        $id = (string) $request->input('server');
        $server = Server::query()->where('uuidShort', $id)->orWhere('uuid', $id)->firstOrFail();
        $user = $request->user();
        abort_unless($user && $user->can(Permission::ACTION_FILE_CREATE, $server), 403, 'You do not have permission to create files on this server.');
        abort_if($server->isSuspended(), 409, 'This server is suspended.');
        return $server;
    }

    function vicSftpConnect(Request $request): SFTP
    {
        $host = trim((string) $request->input('host'));
        $port = (int) ($request->input('port') ?: 22);
        abort_if($host === '' || $port < 1 || $port > 65535, 422, 'Enter a valid host and port.');
        // refuse private / loopback targets so the panel cannot be used to probe its own network
        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : (gethostbynamel($host) ?: []);
        abort_if(!$ips, 422, 'That host name could not be resolved.');
        foreach ($ips as $ip) {
            abort_unless(filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE), 422, 'Private and local addresses are not allowed.');
        }
        $sftp = new SFTP($host, $port, 15);
        if (!@$sftp->login((string) $request->input('username'), (string) $request->input('password'))) {
            abort(422, 'Could not log in to the remote SFTP server. Check the host, port, username and password.');
        }
        return $sftp;
    }

    function vicSftpClean(string $p): string
    {
        $parts = [];
        foreach (explode('/', str_replace('\\', '/', $p)) as $s) {
            if ($s === '' || $s === '.') continue;
            if ($s === '..') { array_pop($parts); continue; }
            $parts[] = $s;
        }
        return '/' . implode('/', $parts);
    }
}

Route::middleware(['throttle:240,1'])->group(function () {
    Route::post('/sftp/list', function (Request $request) {
        vicSftpServer($request);
        $sftp = vicSftpConnect($request);
        $root = vicSftpClean((string) ($request->input('path') ?: '/'));
        $out = [];
        $walk = function (string $dir, string $rel) use (&$walk, &$out, $sftp) {
            $list = $sftp->rawlist($dir);
            if (!is_array($list)) return;
            foreach ($list as $name => $a) {
                if ($name === '.' || $name === '..') continue;
                $full = rtrim($dir, '/') . '/' . $name;
                $r = ltrim($rel . '/' . $name, '/');
                if (($a['type'] ?? 0) === 2) { $out[] = ['path' => $r, 'dir' => true, 'size' => 0]; if (count($out) < 20000) $walk($full, $r); }
                elseif (($a['type'] ?? 0) === 1) $out[] = ['path' => $r, 'dir' => false, 'size' => (int) ($a['size'] ?? 0)];
                if (count($out) >= 20000) return;
            }
        };
        if (!$sftp->is_dir($root)) abort(422, 'That remote folder does not exist.');
        $walk($root, '');
        return response()->json(['root' => $root, 'items' => $out, 'truncated' => count($out) >= 20000]);
    });

    Route::post('/sftp/copy', function (Request $request) {
        @set_time_limit(300);
        $server = vicSftpServer($request);
        $sftp = vicSftpConnect($request);
        $rel = ltrim(vicSftpClean((string) $request->input('file')), '/');
        abort_if($rel === '', 422, 'No file given.');
        $src = rtrim(vicSftpClean((string) $request->input('path')), '/') . '/' . $rel;
        $dest = vicSftpClean(rtrim((string) ($request->input('target') ?: '/'), '/') . '/' . $rel);
        $size = $sftp->filesize($src);
        abort_if($size === false, 404, 'Remote file not found.');
        abort_if($size > 256 * 1024 * 1024, 413, 'Files over 256 MB are skipped — move those with an SFTP client.');
        $data = $sftp->get($src);
        abort_if($data === false, 422, 'Could not read the remote file.');
        app(DaemonFileRepository::class)->setServer($server)->putContent($dest, $data);
        return response()->json(['ok' => true, 'path' => $dest, 'size' => strlen($data)]);
    });
});
