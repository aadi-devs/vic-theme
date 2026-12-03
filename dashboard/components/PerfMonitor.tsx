import React, { useEffect, useRef, useState } from 'react';
import http from '@/api/http';
import { ServerContext } from '@/state/server';
import { SocketEvent } from '@/components/server/events';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import ServerContentBlock from '@/components/elements/ServerContentBlock';

/*
 * Vic Theme – Performance monitor (Spark-style, in panel).
 * Container metrics (CPU/RAM/disk/net) come live from the console websocket.
 * Minecraft metrics (TPS, tick-time percentiles, CPU, heap/GC, threads, per-world
 * entities, per-plugin tick share, last crash) are read from the DreamNodes
 * Monitor plugin's plugins/DreamNodesMonitor/metrics.json via the file API.
 */

const CAP = 90;

const fmtBytes = (b: number) => {
    if (!b || b <= 0) return '0 B';
    const u = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
    const i = Math.min(u.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
    return (b / Math.pow(1024, i)).toFixed(i ? 1 : 0) + ' ' + u[i];
};
const fmtRate = (b: number) => fmtBytes(b) + '/s';
const fmtUptime = (ms: number) => {
    if (!ms || ms < 0) return '—';
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
};
const ago = (ts: number) => {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return s + 's ago';
    const m = Math.floor(s / 60);
    if (m < 60) return m + 'm ago';
    const h = Math.floor(m / 60);
    return h < 24 ? h + 'h ago' : Math.floor(h / 24) + 'd ago';
};
const tpsColor = (t: number) => (t >= 19 ? '#8fe0c0' : t >= 15 ? '#ffcf9e' : '#ff8a80');
const msptColor = (m: number) => (m <= 0 ? '#c9b3a4' : m < 25 ? '#8fe0c0' : m <= 50 ? '#ffcf9e' : '#ff8a80');

const Spark = ({ data, max, color, h = 54 }: { data: number[]; max: number; color: string; h?: number }) => {
    const w = 320;
    const vals = data.filter((v) => v !== null && !isNaN(v) && v >= 0);
    const n = data.length;
    const top = max > 0 ? max : Math.max(1, ...vals);
    const pts = data.map((v, i) => {
        const x = n <= 1 ? w : (i / (CAP - 1)) * w;
        const y = v == null || isNaN(v) || v < 0 ? h : h - Math.max(0, Math.min(1, v / top)) * (h - 4) - 2;
        return [x, y];
    });
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = n > 1 ? `${line} L ${pts[pts.length - 1][0].toFixed(1)} ${h} L ${pts[0][0].toFixed(1)} ${h} Z` : '';
    const id = 'g' + color.replace(/[^a-z0-9]/gi, '');
    return (
        <svg className={'vic-pf-spark'} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio={'none'}>
            <defs><linearGradient id={id} x1={'0'} y1={'0'} x2={'0'} y2={'1'}><stop offset={'0%'} stopColor={color} stopOpacity={0.35} /><stop offset={'100%'} stopColor={color} stopOpacity={0} /></linearGradient></defs>
            {area && <path d={area} fill={`url(#${id})`} />}
            {n > 1 && <path d={line} fill={'none'} stroke={color} strokeWidth={2} vectorEffect={'non-scaling-stroke'} strokeLinejoin={'round'} />}
        </svg>
    );
};

const Stat = ({ label, value, sub, color }: { label: string; value: React.ReactNode; sub?: string; color?: string }) => (
    <div className={'vic-pf-stat'}>
        <small>{label}</small>
        <b style={color ? { color } : undefined}>{value}</b>
        {sub && <span>{sub}</span>}
    </div>
);

export default () => {
    const uuid = ServerContext.useStoreState((s) => s.server.data!.uuid);
    const status = ServerContext.useStoreState((s) => s.status.value);
    const limits = ServerContext.useStoreState((s) => s.server.data!.limits);

    // live container stats
    const cpu = useRef<number[]>([]);
    const mem = useRef<number[]>([]);
    const din = useRef<number[]>([]);
    const dout = useRef<number[]>([]);
    const prev = useRef<{ tx: number; rx: number }>({ tx: -1, rx: -1 });
    const [, bump] = useState(0);
    const [cur, setCur] = useState({ cpu: 0, mem: 0, disk: 0, up: 0, in: 0, out: 0 });

    // plugin metrics
    const [m, setM] = useState<any | null>(null);
    const [mState, setMState] = useState<'load' | 'ok' | 'none'>('load');

    useWebsocketEvent(SocketEvent.STATS, (raw: string) => {
        let v: any; try { v = JSON.parse(raw); } catch (e) { return; }
        const inR = prev.current.rx < 0 ? 0 : Math.max(0, v.network.rx_bytes - prev.current.rx);
        const outR = prev.current.tx < 0 ? 0 : Math.max(0, v.network.tx_bytes - prev.current.tx);
        prev.current = { tx: v.network.tx_bytes, rx: v.network.rx_bytes };
        const push = (a: React.MutableRefObject<number[]>, x: number) => { a.current.push(x); if (a.current.length > CAP) a.current.shift(); };
        push(cpu, v.cpu_absolute); push(mem, Math.floor(v.memory_bytes / 1048576)); push(din, inR); push(dout, outR);
        setCur({ cpu: v.cpu_absolute, mem: v.memory_bytes, disk: v.disk_bytes, up: v.uptime || 0, in: inR, out: outR });
        bump((x) => x + 1);
    });

    useEffect(() => {
        let live = true;
        const pull = () => {
            http.get(`/api/client/servers/${uuid}/files/contents`, { params: { file: '/plugins/DreamNodesMonitor/metrics.json' }, transformResponse: (r) => r, responseType: 'text' })
                .then(({ data }) => { if (!live) return; try { setM(JSON.parse(data)); setMState('ok'); } catch (e) { setMState('none'); } })
                .catch(() => { if (live) setMState((s) => (s === 'ok' ? 'ok' : 'none')); });
        };
        pull();
        const t = setInterval(pull, 5000);
        return () => { live = false; clearInterval(t); };
    }, [uuid]);

    const off = status === 'offline' || status === undefined;
    const memLimit = limits.memory ? limits.memory * 1048576 : 0;
    const diskLimit = limits.disk ? limits.disk * 1048576 : 0;
    const cpuLimit = limits.cpu || 0;
    const diskPct = diskLimit ? Math.round((cur.disk / diskLimit) * 100) : 0;
    const netMax = Math.max(1, ...din.current, ...dout.current);

    const hist = (k: string): number[] => (m && Array.isArray(m[k]) ? m[k].map((x: any) => (x == null ? -1 : x)) : []);

    return (
        <ServerContentBlock title={'Performance'}>
            <div className={'vic-vc vic-pf'}>
                {off && <div className={'vic-vc-card vic-pf-off'}>The server is offline. Live performance appears here once it is running.</div>}

                {/* ---- Minecraft performance (plugin) ---- */}
                {mState === 'ok' && m && (
                    <>
                        <div className={'vic-pf-section'}>
                            <h2>Minecraft performance</h2>
                            <span className={m.ts && Date.now() - m.ts < 20000 ? 'live' : ''}>{m.ts ? 'updated ' + ago(m.ts) : ''}</span>
                        </div>

                        <div className={'vic-pf-tiles'}>
                            <div className={'vic-vc-card vic-pf-tile'}>
                                <div className={'vic-pf-tile-h'}><small>TPS</small></div>
                                <b style={{ color: tpsColor(m.tps1 ?? 0) }}>{m.tps1 != null ? m.tps1.toFixed(1) : '—'}</b>
                                <span>5m {m.tps5 != null ? m.tps5.toFixed(1) : '—'} · 15m {m.tps15 != null ? m.tps15.toFixed(1) : '—'}</span>
                                <Spark data={hist('tpsHistory')} max={20} color={tpsColor(m.tps1 ?? 0)} h={40} />
                            </div>
                            <div className={'vic-vc-card vic-pf-tile'}>
                                <div className={'vic-pf-tile-h'}><small>Tick time</small></div>
                                <b style={{ color: msptColor(m.msptAvg ?? 0) }}>{m.msptAvg != null ? m.msptAvg.toFixed(1) + ' ms' : '—'}</b>
                                <span>95th {m.mspt95 != null ? m.mspt95.toFixed(1) : '—'} · max {m.msptMax != null ? m.msptMax.toFixed(1) : '—'} ms</span>
                                <Spark data={hist('msptHistory')} max={Math.max(50, m.msptMax || 0)} color={msptColor(m.msptAvg ?? 0)} h={40} />
                            </div>
                            <div className={'vic-vc-card vic-pf-tile'}>
                                <div className={'vic-pf-tile-h'}><small>CPU (process)</small></div>
                                <b>{m.cpuProcess != null ? m.cpuProcess.toFixed(0) + '%' : '—'}</b>
                                <span>system {m.cpuSystem != null ? m.cpuSystem.toFixed(0) + '%' : '—'} · load {m.loadAvg != null && m.loadAvg >= 0 ? m.loadAvg.toFixed(2) : '—'}</span>
                                <Spark data={hist('cpuHistory')} max={100} color={'#ffcf9e'} h={40} />
                            </div>
                            <div className={'vic-vc-card vic-pf-tile'}>
                                <div className={'vic-pf-tile-h'}><small>Heap</small>{m.heapMax > 0 && <em className={m.heapUsed / m.heapMax >= 0.9 ? 'hot' : ''}>{Math.round((m.heapUsed / m.heapMax) * 100)}%</em>}</div>
                                <b>{fmtBytes(m.heapUsed)}</b>
                                <span>of {fmtBytes(m.heapMax)} · GC {m.gcCount}×, {(m.gcTimeMs / 1000).toFixed(1)}s</span>
                            </div>
                        </div>

                        <div className={'vic-vc-card'}>
                            <div className={'vic-vc-h'}><h3>Tick-time distribution</h3></div>
                            <div className={'vic-pf-dist'}>
                                <Stat label={'Min'} value={(m.msptMin ?? -1) >= 0 ? m.msptMin.toFixed(1) + ' ms' : '—'} />
                                <Stat label={'Median'} value={(m.msptMedian ?? -1) >= 0 ? m.msptMedian.toFixed(1) + ' ms' : '—'} />
                                <Stat label={'95th %'} value={(m.mspt95 ?? -1) >= 0 ? m.mspt95.toFixed(1) + ' ms' : '—'} color={msptColor(m.mspt95 ?? 0)} />
                                <Stat label={'Max'} value={(m.msptMax ?? -1) >= 0 ? m.msptMax.toFixed(1) + ' ms' : '—'} color={msptColor(m.msptMax ?? 0)} />
                                <Stat label={'Threads'} value={m.threads ?? '—'} sub={m.threadsPeak ? 'peak ' + m.threadsPeak : ''} />
                                <Stat label={'Players'} value={(m.players ?? -1) >= 0 ? m.players + (m.maxPlayers > 0 ? ' / ' + m.maxPlayers : '') : '—'} />
                                <Stat label={'Uptime'} value={fmtUptime(m.uptimeMs)} />
                                <Stat label={'Last crash'} value={m.lastCrash ? ago(m.lastCrash) : 'none seen'} color={m.lastCrash ? '#ff8a80' : undefined} />
                            </div>
                        </div>

                        <div className={'vic-pf-two'}>
                            <div className={'vic-vc-card'}>
                                <div className={'vic-vc-h'}><h3>Plugins by tick time</h3><span className={'vic-pf-now'}>last {m.windowSec || 60}s</span></div>
                                {(!m.plugins || m.plugins.length === 0)
                                    ? <div className={'vic-vc-load'}>No plugin is taking measurable tick time right now.</div>
                                    : <div className={'vic-pf-plugs'}>
                                        {m.plugins.slice(0, 15).map((p: any) => (
                                            <div key={p.name} className={'vic-pf-plug'}>
                                                <b>{p.name}</b>
                                                <div className={'vic-pf-plugbar'}><i style={{ width: Math.min(100, p.pct) + '%' }} /></div>
                                                <small>{p.pct.toFixed(1)}%</small>
                                            </div>
                                        ))}
                                    </div>}
                            </div>
                            <div className={'vic-vc-card'}>
                                <div className={'vic-vc-h'}><h3>Worlds</h3></div>
                                {(!m.worlds || m.worlds.length === 0)
                                    ? <div className={'vic-vc-load'}>No world data.</div>
                                    : <div className={'vic-pf-worlds'}>
                                        <div className={'vic-pf-wh'}><span>World</span><span>Entities</span><span>Chunks</span><span>Players</span></div>
                                        {m.worlds.map((w: any) => (
                                            <div key={w.name} className={'vic-pf-wr'}><span>{w.name}</span><span>{w.entities}</span><span>{w.chunks}</span><span>{w.players}</span></div>
                                        ))}
                                    </div>}
                            </div>
                        </div>
                    </>
                )}

                {mState === 'none' && !off && (
                    <div className={'vic-vc-card vic-pf-hint'}>
                        <b>Install the DreamNodes Monitor plugin</b>
                        <span>TPS, tick-time, per-plugin timings, GC and world stats show here once the monitor plugin is running on this server. It writes <code>plugins/DreamNodesMonitor/metrics.json</code>, which this page reads.</span>
                    </div>
                )}

                {/* ---- Container metrics (always, from Wings) ---- */}
                <div className={'vic-pf-section'}><h2>Container</h2></div>
                <div className={'vic-pf-tiles'}>
                    <div className={'vic-vc-card vic-pf-tile'}>
                        <div className={'vic-pf-tile-h'}><small>CPU</small>{cpuLimit > 0 && <em>{Math.round(cur.cpu / cpuLimit * 100)}%</em>}</div>
                        <b>{off ? '—' : cur.cpu.toFixed(1) + '%'}</b><span>{cpuLimit ? 'limit ' + cpuLimit + '%' : 'unlimited'}</span>
                        <Spark data={off ? [] : cpu.current} max={cpuLimit || Math.max(1, ...cpu.current)} color={'#ffcf9e'} h={40} />
                    </div>
                    <div className={'vic-vc-card vic-pf-tile'}>
                        <div className={'vic-pf-tile-h'}><small>Memory</small>{memLimit > 0 && <em className={cur.mem / memLimit >= 0.9 ? 'hot' : ''}>{Math.round(cur.mem / memLimit * 100)}%</em>}</div>
                        <b>{off ? '—' : fmtBytes(cur.mem)}</b><span>{memLimit ? 'of ' + fmtBytes(memLimit) : 'unlimited'}</span>
                        <Spark data={off ? [] : mem.current} max={memLimit / 1048576} color={'#f3a9c0'} h={40} />
                    </div>
                    <div className={'vic-vc-card vic-pf-tile'}>
                        <div className={'vic-pf-tile-h'}><small>Disk</small>{diskLimit > 0 && <em>{diskPct}%</em>}</div>
                        <b>{off ? '—' : fmtBytes(cur.disk)}</b><span>{diskLimit ? 'of ' + fmtBytes(diskLimit) : 'unlimited'}</span>
                        <div className={'vic-pf-barwrap'}><i style={{ width: Math.min(100, diskPct) + '%' }} /></div>
                    </div>
                    <div className={'vic-vc-card vic-pf-tile'}>
                        <div className={'vic-pf-tile-h'}><small>Network</small></div>
                        <b>{off ? '—' : fmtRate(cur.in + cur.out)}</b><span>↓ {fmtRate(cur.in)} · ↑ {fmtRate(cur.out)}</span>
                        <Spark data={off ? [] : din.current} max={netMax} color={'#aef3c8'} h={40} />
                    </div>
                </div>
            </div>
        </ServerContentBlock>
    );
};
