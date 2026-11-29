import React, { useEffect, useRef, useState } from 'react';
import http from '@/api/http';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';

/*
 * Vic Theme – SFTP importer.
 * Pull files from any other host's SFTP (old host, VPS, friend's server) straight into this server.
 * The panel reads the remote side; the browser drives it one file at a time so long imports never time out.
 */

type Item = { path: string; dir: boolean; size: number };
type Row = Item & { state: 'wait' | 'run' | 'done' | 'fail' | 'skip'; err?: string };

const BASE = '/api/client/extensions/victheme/sftp';
const fmt = (b: number) => (b > 1073741824 ? (b / 1073741824).toFixed(2) + ' GiB' : b > 1048576 ? (b / 1048576).toFixed(1) + ' MiB' : b > 1024 ? Math.round(b / 1024) + ' KiB' : b + ' B');
const errMsg = (e: any) => e?.response?.data?.message || e?.response?.data?.errors?.[0]?.detail || e?.message || 'Something went wrong.';
const SKIP = /(^|\/)(session\.lock|\.paper-remapped|cache|logs)(\/|$)/i;

export default () => {
    const id = ServerContext.useStoreState((s) => s.server.data!.id);
    const status = ServerContext.useStoreState((s) => s.status.value);

    const [host, setHost] = useState('');
    const [port, setPort] = useState('2022');
    const [user, setUser] = useState('');
    const [pass, setPass] = useState('');
    const [path, setPath] = useState('/');
    const [target, setTarget] = useState('/');
    const [skipJunk, setSkipJunk] = useState(true);
    const [overwrite] = useState(true);

    const [busy, setBusy] = useState<'' | 'scan' | 'copy'>('');
    const [err, setErr] = useState('');
    const [items, setItems] = useState<Row[] | null>(null);
    const [pick, setPick] = useState<Record<string, boolean>>({});
    const [done, setDone] = useState<string>('');
    const stop = useRef(false);
    const alive = useRef(true);
    useEffect(() => () => { alive.current = false; stop.current = true; }, []);

    const creds = () => ({ server: id, host: host.trim(), port: parseInt(port, 10) || 22, username: user, password: pass, path });

    const scan = async () => {
        setErr(''); setItems(null); setDone(''); setBusy('scan');
        try {
            const { data } = await http.post(BASE + '/list', creds(), { timeout: 120000 });
            const rows: Row[] = (data.items as Item[]).map((i) => ({ ...i, state: 'wait' }));
            const top: Record<string, boolean> = {};
            rows.forEach((r) => { const t = r.path.split('/')[0]; if (!(t in top)) top[t] = !(skipJunk && SKIP.test(t)); });
            if (alive.current) { setItems(rows); setPick(top); if (data.truncated) setErr('Only the first 20,000 entries were listed. Import a sub-folder for the rest.'); }
        } catch (e) { alive.current && setErr(errMsg(e)); }
        finally { alive.current && setBusy(''); }
    };

    const files = (items || []).filter((r) => !r.dir && pick[r.path.split('/')[0]] && !(skipJunk && SKIP.test(r.path)));
    const total = files.reduce((a, r) => a + r.size, 0);
    const moved = files.filter((r) => r.state === 'done').reduce((a, r) => a + r.size, 0);
    const failed = files.filter((r) => r.state === 'fail');

    const start = async () => {
        if (!items) return;
        stop.current = false; setBusy('copy'); setErr(''); setDone('');
        const list = files.filter((r) => r.state !== 'done');
        let i = 0;
        const worker = async () => {
            while (!stop.current && i < list.length) {
                const r = list[i++];
                if (r.size > 256 * 1024 * 1024) { r.state = 'skip'; r.err = 'Over 256 MB'; continue; }
                r.state = 'run'; alive.current && setItems((x) => (x ? [...x] : x));
                try {
                    await http.post(BASE + '/copy', { ...creds(), file: r.path, target, overwrite }, { timeout: 300000 });
                    r.state = 'done';
                } catch (e) { r.state = 'fail'; r.err = errMsg(e); }
                alive.current && setItems((x) => (x ? [...x] : x));
            }
        };
        await Promise.all([worker(), worker(), worker()]);
        if (!alive.current) return;
        setBusy('');
        const f = list.filter((r) => r.state === 'fail').length, s = list.filter((r) => r.state === 'skip').length;
        setDone(stop.current ? 'Import paused.' : f || s ? `Finished with ${f} failed and ${s} skipped file(s).` : 'Import finished. Every file is on this server now.');
    };

    const tops = items ? Array.from(new Set(items.map((r) => r.path.split('/')[0]))).sort((a, b) => {
        const da = items.some((r) => r.path === a && r.dir), db = items.some((r) => r.path === b && r.dir);
        return da === db ? a.localeCompare(b) : da ? -1 : 1;
    }) : [];
    const sizeOf = (t: string) => (items || []).filter((r) => !r.dir && (r.path === t || r.path.startsWith(t + '/'))).reduce((a, r) => a + r.size, 0);
    const pct = total ? Math.round((moved / total) * 100) : 0;

    return (
        <ServerContentBlock title={'SFTP Import'}>
            <div className={'vic-vc vic-sf'}>
                <div className={'vic-vc-card'}>
                    <div className={'vic-vc-h'}><span>1</span><h3>Connect to the other server</h3></div>
                    <div className={'vic-sf-form'}>
                        <label className={'w2'}>Host<input placeholder={'old-host.example.com'} value={host} onChange={(e) => setHost(e.target.value)} /></label>
                        <label>Port<input value={port} onChange={(e) => setPort(e.target.value.replace(/\D/g, ''))} /></label>
                        <label>Username<input placeholder={'user.1a2b3c4d'} value={user} onChange={(e) => setUser(e.target.value)} autoComplete={'off'} /></label>
                        <label>Password<input type={'password'} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete={'new-password'} /></label>
                        <label>Remote folder<input value={path} onChange={(e) => setPath(e.target.value)} /></label>
                        <label>Put files in<input value={target} onChange={(e) => setTarget(e.target.value)} /></label>
                    </div>
                    <div className={'vic-sf-foot'}>
                        <label className={'vic-vc-sw'}><input type={'checkbox'} checked={skipJunk} onChange={(e) => setSkipJunk(e.target.checked)} /><i />Skip logs, cache and lock files</label>
                        <button type={'button'} className={'vic-vc-go'} disabled={!host || !user || !!busy} onClick={scan}>{busy === 'scan' ? 'Connecting…' : 'Connect & scan'}</button>
                    </div>
                    <p className={'vic-sf-note'}>Your password is only used for this import and is never saved. Coming from another Pterodactyl host? Use its SFTP details from the old server’s Settings page (port is usually 2022).</p>
                    {err && <div className={'vic-vc-warn'}>{err}</div>}
                </div>

                {items && (
                    <div className={'vic-vc-card'}>
                        <div className={'vic-vc-h'}><span>2</span><h3>Choose what to import</h3>
                            <button type={'button'} className={'vic-vc-ghost vic-pm-sm'} disabled={!!busy} onClick={() => setPick(Object.fromEntries(tops.map((t) => [t, true])))}>Select all</button>
                            <button type={'button'} className={'vic-vc-ghost vic-pm-sm'} disabled={!!busy} onClick={() => setPick({})}>None</button>
                        </div>
                        {!tops.length && <div className={'vic-vc-load'}>That folder is empty.</div>}
                        <div className={'vic-sf-list'}>
                            {tops.map((t) => {
                                const isDir = items.some((r) => r.path === t && r.dir);
                                return (
                                    <label key={t} className={'vic-sf-row'}>
                                        <input type={'checkbox'} disabled={!!busy} checked={!!pick[t]} onChange={(e) => setPick((p) => ({ ...p, [t]: e.target.checked }))} />
                                        <i className={isDir ? 'd' : 'f'} />
                                        <b>{t}{isDir ? '/' : ''}</b>
                                        <small>{fmt(sizeOf(t))}</small>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                )}

                {items && (
                    <div className={'vic-vc-card vic-sf-run'}>
                        <div className={'vic-sf-top'}>
                            <div><small>{busy === 'copy' ? 'Importing…' : done || 'Ready'}</small><b>{files.filter((r) => r.state === 'done').length} / {files.length} files · {fmt(moved)} of {fmt(total)}</b></div>
                            {busy === 'copy'
                                ? <button type={'button'} className={'vic-vc-ghost'} onClick={() => { stop.current = true; }}>Pause</button>
                                : <button type={'button'} className={'vic-vc-go'} disabled={!files.length || files.every((r) => r.state === 'done')} onClick={start}>{moved ? 'Resume import' : 'Start import'}</button>}
                        </div>
                        <div className={'vic-sf-bar'}><i style={{ width: pct + '%' }} /></div>
                        {status === 'running' && !busy && !moved && <p className={'vic-sf-note'}>Tip: stop the server before importing worlds so files are not in use.</p>}
                        {busy === 'copy' && <div className={'vic-sf-now'}>{files.filter((r) => r.state === 'run').map((r) => <span key={r.path}>{r.path}</span>)}</div>}
                        {failed.length > 0 && (
                            <div className={'vic-sf-fail'}>
                                {failed.slice(0, 50).map((r) => <div key={r.path}><b>{r.path}</b><small>{r.err}</small></div>)}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </ServerContentBlock>
    );
};
