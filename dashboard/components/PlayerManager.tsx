import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import http from '@/api/http';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';

/*
 * Vic Theme – Player manager.
 * Online players come from the console ("list" command read over the server websocket).
 * Ops, whitelist, bans and recent players come from the server's own JSON files.
 * Every action is a normal console command, so it works on Paper, Purpur, Spigot, Fabric, Vanilla…
 */

type P = { name: string; uuid?: string; level?: number; reason?: string; source?: string; created?: string; expires?: string; ip?: string };
type Tab = 'online' | 'recent' | 'ops' | 'whitelist' | 'bans' | 'ipbans';

const TABS: Array<[Tab, string]> = [['online', 'Online'], ['recent', 'All players'], ['ops', 'Operators'], ['whitelist', 'Whitelist'], ['bans', 'Banned'], ['ipbans', 'IP bans']];
const head = (p: P) => `https://mc-heads.net/avatar/${encodeURIComponent(p.uuid || p.name)}/64`;
const clean = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '').replace(/§./g, '');
const safe = (s: string) => s.replace(/[^\w.\-]/g, '').slice(0, 16);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default () => {
    const uuid = ServerContext.useStoreState((s) => s.server.data!.uuid);
    const status = ServerContext.useStoreState((s) => s.status.value);
    const socket = ServerContext.useStoreState((s) => s.socket.instance);
    const connected = ServerContext.useStoreState((s) => s.socket.connected);

    const [tab, setTab] = useState<Tab>('online');
    const [online, setOnline] = useState<string[] | null>(null);
    const [max, setMax] = useState<number | null>(null);
    const [lists, setLists] = useState<Record<string, P[]>>({});
    const [q, setQ] = useState('');
    const [add, setAdd] = useState('');
    const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
    const [ask, setAsk] = useState<{ title: string; cmd: (reason: string) => string; reason: boolean } | null>(null);
    const [reason, setReason] = useState('');
    const alive = useRef(true);
    useEffect(() => () => { alive.current = false; }, []);

    const flash = (ok: boolean, msg: string) => { setToast({ ok, msg }); setTimeout(() => alive.current && setToast(null), 3500); };

    const readJson = (file: string) =>
        http.get(`/api/client/servers/${uuid}/files/contents`, { params: { file }, transformResponse: (r) => r, responseType: 'text' })
            .then(({ data }) => { try { return JSON.parse(data) as any[]; } catch (e) { return []; } })
            .catch(() => [] as any[]);

    const loadFiles = useCallback(async () => {
        const [ops, wl, bans, ipb, cache] = await Promise.all(['/ops.json', '/whitelist.json', '/banned-players.json', '/banned-ips.json', '/usercache.json'].map(readJson));
        if (!alive.current) return;
        setLists({
            ops: ops.map((o: any) => ({ name: o.name, uuid: o.uuid, level: o.level })),
            whitelist: wl.map((o: any) => ({ name: o.name, uuid: o.uuid })),
            bans: bans.map((o: any) => ({ name: o.name, uuid: o.uuid, reason: o.reason, source: o.source, created: o.created, expires: o.expires })),
            ipbans: ipb.map((o: any) => ({ name: o.ip, ip: o.ip, reason: o.reason, source: o.source, created: o.created })),
            recent: cache.map((o: any) => ({ name: o.name, uuid: o.uuid, expires: o.expiresOn })),
        });
    }, [uuid]);

    /* online list: send "list", read the answer from the console stream */
    const refreshOnline = useCallback(() => {
        if (!socket || !connected || status !== 'running') { setOnline(status === 'running' ? null : []); return; }
        const re = /There (?:are|is) (\d+)(?: of a max of|\/| out of maximum) ?(\d+)? players? online[:.]?\s*(.*)$/i;
        const on = (line: string) => {
            const m = re.exec(clean(line));
            if (!m) return;
            socket.removeListener('console output', on);
            if (!alive.current) return;
            setMax(m[2] ? parseInt(m[2], 10) : null);
            const names = (m[3] || '').split(',').map((s) => s.trim().replace(/^\[[^\]]*\]\s*/, '')).filter(Boolean);
            setOnline(names);
        };
        socket.addListener('console output', on);
        socket.send('send command', 'list');
        setTimeout(() => socket.removeListener('console output', on), 6000);
    }, [socket, connected, status]);

    useEffect(() => { loadFiles(); }, [loadFiles]);
    useEffect(() => { refreshOnline(); const t = setInterval(refreshOnline, 15000); return () => clearInterval(t); }, [refreshOnline]);

    const run = async (cmd: string, msg: string) => {
        if (status !== 'running') return flash(false, 'Start the server first — player commands run in the console.');
        try {
            await http.post(`/api/client/servers/${uuid}/command`, { command: cmd });
            flash(true, msg);
            await sleep(1200);
            loadFiles(); refreshOnline();
        } catch (e: any) { flash(false, e?.response?.data?.errors?.[0]?.detail || 'Command failed.'); }
    };

    const rows: P[] = useMemo(() => {
        let r: P[] = tab === 'online' ? (online || []).map((n) => lists.recent?.find((x) => x.name.toLowerCase() === n.toLowerCase()) || { name: n }) : lists[tab] || [];
        if (q) r = r.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
        return r;
    }, [tab, online, lists, q]);

    const isOp = (n: string) => !!lists.ops?.some((p) => p.name.toLowerCase() === n.toLowerCase());
    const isWl = (n: string) => !!lists.whitelist?.some((p) => p.name.toLowerCase() === n.toLowerCase());
    const isOn = (n: string) => !!online?.some((p) => p.toLowerCase() === n.toLowerCase());

    const addAction = () => {
        const n = tab === 'ipbans' ? add.trim().replace(/[^\d.:a-fA-F]/g, '') : safe(add.trim());
        if (!n) return;
        setAdd('');
        if (tab === 'ops') run(`op ${n}`, `${n} is now an operator.`);
        else if (tab === 'whitelist') run(`whitelist add ${n}`, `${n} added to the whitelist.`);
        else if (tab === 'bans') setAsk({ title: `Ban ${n}`, reason: true, cmd: (r) => `ban ${n}${r ? ' ' + r : ''}` });
        else if (tab === 'ipbans') setAsk({ title: `Ban IP ${n}`, reason: true, cmd: (r) => `ban-ip ${n}${r ? ' ' + r : ''}` });
    };

    const counts: Record<Tab, number> = {
        online: online?.length || 0, recent: lists.recent?.length || 0, ops: lists.ops?.length || 0,
        whitelist: lists.whitelist?.length || 0, bans: lists.bans?.length || 0, ipbans: lists.ipbans?.length || 0,
    };

    return (
        <ServerContentBlock title={'Players'}>
            <div className={'vic-vc vic-pm'}>
                <div className={'vic-pm-stats'}>
                    {[['Online now', status === 'running' ? `${counts.online}${max ? ' / ' + max : ''}` : 'Offline'], ['Players seen', counts.recent], ['Operators', counts.ops], ['Banned', counts.bans + counts.ipbans]].map(([l, v]) => (
                        <div key={l as string} className={'vic-vc-card'}><small>{l}</small><b>{v}</b></div>
                    ))}
                </div>

                <div className={'vic-vc-card'}>
                    <div className={'vic-vc-h'}>
                        <div className={'vic-vc-pills'}>
                            {TABS.map(([k, l]) => <button key={k} type={'button'} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}<em>{counts[k]}</em></button>)}
                        </div>
                        <div style={{ flex: 1 }} />
                        <div className={'vic-vc-find'}><input placeholder={'Search players'} value={q} onChange={(e) => setQ(e.target.value)} /></div>
                        <button type={'button'} className={'vic-vc-ghost vic-pm-sm'} onClick={() => { loadFiles(); refreshOnline(); }}>Refresh</button>
                    </div>

                    {['ops', 'whitelist', 'bans', 'ipbans'].includes(tab) && (
                        <div className={'vic-pm-add'}>
                            <input placeholder={tab === 'ipbans' ? 'IP address' : 'Player name'} value={add} onChange={(e) => setAdd(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addAction()} />
                            <button type={'button'} className={'vic-vc-go vic-pm-sm'} onClick={addAction}>{tab === 'ops' ? 'Make operator' : tab === 'whitelist' ? 'Add to whitelist' : 'Ban'}</button>
                            {tab === 'whitelist' && <>
                                <button type={'button'} className={'vic-vc-ghost vic-pm-sm'} onClick={() => run('whitelist on', 'Whitelist turned on.')}>Turn on</button>
                                <button type={'button'} className={'vic-vc-ghost vic-pm-sm'} onClick={() => run('whitelist off', 'Whitelist turned off.')}>Turn off</button>
                            </>}
                        </div>
                    )}

                    {status !== 'running' && tab === 'online' && <div className={'vic-vc-load'}>The server is offline, so nobody is online. Start it to see players and use actions.</div>}
                    {status === 'running' && tab === 'online' && online === null && <div className={'vic-vc-load'}>Asking the server who is online…</div>}
                    {rows.length === 0 && !(tab === 'online' && (online === null || status !== 'running')) && <div className={'vic-vc-load'}>Nobody here yet.</div>}

                    <div className={'vic-pm-list'}>
                        {rows.map((p) => (
                            <div key={p.name + (p.uuid || '')} className={'vic-pm-row'}>
                                {tab === 'ipbans' ? <div className={'vic-pm-ip'}>IP</div> : <img src={head(p)} alt={''} onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />}
                                <div className={'vic-pm-who'}>
                                    <b>{p.name}{isOn(p.name) && tab !== 'online' && <i className={'vic-pm-dot'} />}{isOp(p.name) && tab !== 'ops' && <em>OP</em>}</b>
                                    <small>{tab === 'bans' || tab === 'ipbans' ? [p.reason, p.source && 'by ' + p.source].filter(Boolean).join(' · ') : tab === 'ops' ? 'Permission level ' + (p.level ?? 4) : p.uuid || ''}</small>
                                </div>
                                <div className={'vic-pm-act'}>
                                    {tab === 'bans' && <button type={'button'} onClick={() => run(`pardon ${p.name}`, `${p.name} unbanned.`)}>Unban</button>}
                                    {tab === 'ipbans' && <button type={'button'} onClick={() => run(`pardon-ip ${p.ip}`, `${p.ip} unbanned.`)}>Unban</button>}
                                    {tab !== 'bans' && tab !== 'ipbans' && <>
                                        {isOp(p.name) ? <button type={'button'} onClick={() => run(`deop ${p.name}`, `${p.name} is no longer an operator.`)}>De-op</button>
                                            : <button type={'button'} onClick={() => run(`op ${p.name}`, `${p.name} is now an operator.`)}>Op</button>}
                                        {isWl(p.name) ? <button type={'button'} onClick={() => run(`whitelist remove ${p.name}`, `${p.name} removed from the whitelist.`)}>Unwhitelist</button>
                                            : <button type={'button'} onClick={() => run(`whitelist add ${p.name}`, `${p.name} whitelisted.`)}>Whitelist</button>}
                                        {isOn(p.name) && <>
                                            <button type={'button'} onClick={() => run(`gamemode survival ${p.name}`, `${p.name} → survival.`)}>Survival</button>
                                            <button type={'button'} onClick={() => run(`gamemode creative ${p.name}`, `${p.name} → creative.`)}>Creative</button>
                                            <button type={'button'} className={'warn'} onClick={() => setAsk({ title: `Kick ${p.name}`, reason: true, cmd: (r) => `kick ${p.name}${r ? ' ' + r : ''}` })}>Kick</button>
                                        </>}
                                        <button type={'button'} className={'bad'} onClick={() => setAsk({ title: `Ban ${p.name}`, reason: true, cmd: (r) => `ban ${p.name}${r ? ' ' + r : ''}` })}>Ban</button>
                                    </>}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {toast && <div className={'vic-pm-toast ' + (toast.ok ? 'ok' : 'bad')}>{toast.msg}</div>}

                {ask && (
                    <div className={'vic-vc-modal'} onClick={() => setAsk(null)}>
                        <div className={'vic-vc-box'} onClick={(e) => e.stopPropagation()}>
                            <h2>{ask.title}?</h2>
                            {ask.reason && <input className={'vic-pm-reason'} placeholder={'Reason (optional)'} value={reason} autoFocus onChange={(e) => setReason(e.target.value.replace(/[\r\n]/g, ''))} />}
                            <div className={'vic-vc-row'}>
                                <button type={'button'} className={'vic-vc-ghost'} onClick={() => setAsk(null)}>Cancel</button>
                                <button type={'button'} className={'vic-vc-go'} onClick={() => { const c = ask.cmd(reason.trim()); setAsk(null); setReason(''); run(c, 'Done.'); }}>Confirm</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ServerContentBlock>
    );
};
