<?php
/*
 * DreamNodes Monitor — panel-side crash & out-of-memory watcher.
 * Runs every minute (Blueprint schedule). For each non-suspended server it asks
 * Wings for the current state. When a server that was running is now offline and
 * there is no recent user-issued stop/kill/restart, it is treated as a crash and
 * an alert is sent to the Discord webhook. Clean stops are ignored.
 *
 * Settings file (admin-edited): storage/dreamnodes-monitor.json
 *   { "enabled": true, "webhook": "https://discord.com/api/webhooks/...",
 *     "oom_percent": 95 }
 */

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Pterodactyl\Models\Server;
use Pterodactyl\Repositories\Wings\DaemonServerRepository;

$cfgPath = base_path('storage/dreamnodes-monitor.json');
if (!is_file($cfgPath)) {
    @file_put_contents($cfgPath, json_encode([
        'enabled' => false,
        'webhook' => '',
        'oom_percent' => 95,
    ], JSON_PRETTY_PRINT));
    return;
}
$cfg = json_decode(@file_get_contents($cfgPath), true) ?: [];
if (empty($cfg['enabled']) || empty($cfg['webhook']) || !str_starts_with((string) $cfg['webhook'], 'http')) {
    return;
}
$webhook = $cfg['webhook'];
$oomPct = (int) ($cfg['oom_percent'] ?? 95);

$notify = function (string $title, string $desc, int $color) use ($webhook) {
    try {
        Http::timeout(8)->post($webhook, [
            'username' => 'DreamNodes Monitor',
            'embeds' => [[
                'title' => $title,
                'description' => $desc,
                'color' => $color,
                'footer' => ['text' => 'DreamNodes panel'],
            ]],
        ]);
    } catch (\Throwable $e) {
        // webhook down — ignore
    }
};

Server::query()->where('status', null)->orWhere('status', '!=', 'suspended')
    ->get(['id', 'uuid', 'uuidShort', 'name', 'node_id', 'memory'])
    ->each(function (Server $server) use ($notify, $oomPct) {
        $key = 'vicmon:' . $server->uuid;
        try {
            $details = app(DaemonServerRepository::class)->setServer($server)->getDetails();
        } catch (\Throwable $e) {
            // node unreachable — not a crash; leave last state untouched
            return;
        }

        $state = $details['state'] ?? ($details['utilization']['state'] ?? null);
        $mem = (int) ($details['utilization']['memory_bytes'] ?? 0);
        $limitBytes = (int) ($server->memory) * 1048576;
        $memPct = $limitBytes > 0 ? (int) ($mem * 100 / $limitBytes) : 0;

        $prev = Cache::get($key);
        Cache::put($key, ['state' => $state, 'memPct' => $memPct], now()->addHours(6));

        if (!is_array($prev)) {
            return; // first sighting — nothing to compare yet
        }
        $was = $prev['state'] ?? null;
        $wasMem = (int) ($prev['memPct'] ?? 0);

        // crash = was up, now offline, with no recent intentional power action
        if (in_array($was, ['running', 'starting'], true) && $state === 'offline') {
            $intentional = false;
            try {
                $cutoff = \Carbon\Carbon::now()->subSeconds(180);
                $intentional = DB::table('activity_logs as a')
                    ->join('activity_log_subjects as s', 's.activity_log_id', '=', 'a.id')
                    ->whereIn('a.event', ['server:power.stop', 'server:power.kill', 'server:power.restart'])
                    ->where('s.subject_type', 'server')
                    ->where('s.subject_id', $server->id)
                    ->where('a.timestamp', '>=', $cutoff)
                    ->exists();
            } catch (\Throwable $e) {
                // if we cannot tell, stay quiet rather than cry wolf on a clean stop
                $intentional = true;
            }
            if ($intentional) {
                return;
            }
            $oom = $wasMem >= $oomPct;
            $notify(
                ($oom ? "\u{1F525} Server crashed (out of memory?)" : "\u{1F534} Server crashed") . ' — ' . $server->name,
                ($oom
                    ? "**{$server->name}** went offline while memory was at **{$wasMem}%** of its limit. This looks like an out-of-memory crash."
                    : "**{$server->name}** stopped unexpectedly with no stop command. It looks like a crash.")
                . "\nServer: `{$server->uuidShort}`",
                $oom ? 0xef5a4a : 0xff5252
            );
        }
    });
