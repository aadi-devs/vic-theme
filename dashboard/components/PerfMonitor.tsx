import React, { useRef, useState } from 'react';
import { ServerContext } from '@/state/server';
import { SocketEvent } from '@/components/server/events';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import ServerContentBlock from '@/components/elements/ServerContentBlock';

/*
 * Vic Theme – Performance monitor.
 * Live CPU, memory, disk and network graphs built from the same websocket stats
 * stream the console uses. Pure client; no backend. Crash/offline Discord alerts
 * are handled panel-side by the victheme:watch task.
 */

const CAP = 90; // points held (~ a few minutes)

const fmtBytes = (b: number) => {
    if (b <= 0) return '0 B';
    const u = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
    const i = Math.min(u.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
    return (b / Math.pow(1024, i)).toFixed(i ? 1 : 0) + ' ' + u[i];
};
const fmtRate = (b: number) => fmtBytes(b) + '/s';
const fmtUptime = (ms: number) => {
    if (!ms || ms < 0) return '—';
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    if (d) return `${d}d ${h}h`;
    if (h) return `${h}h ${m}m`;
    return `${m}m ${s % 60}s`;
};

const Spark = ({ data, max, color, h = 54 }: { data: number[]; max: number; color: string; h?: number }) => {
    const w = 320;
    const n = data.length;
    const top = max > 0 ? max : Math.max(1, ...data);
    const pts = data.map((v, i) => {
        const x = n <= 1 ? w : (i / (CAP - 1)) * w;
        const y = h - Math.max(0, Math.min(1, v / top)) * (h - 4) - 2;
        return [x, y];
    });
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = n > 1 ? `${line} L ${pts[pts.length - 1][0].toFixed(1)} ${h} L ${pts[0][0].toFixed(1)} ${h} Z` : '';
    const id = 'g' + color.replace(/[^a-z0-9]/gi, '');
    return (
        <svg className={'vic-pf-spark'} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio={'none'}>
            <defs>
                <linearGradient id={id} x1={'0'} y1={'0'} x2={'0'} y2={'1'}>
                    <stop offset={'0%'} stopColor={color} stopOpacity={0.35} />
                    <stop offset={'100%'} stopColor={color} stopOpacity={0} />
                </linearGradient>
            </defs>
            {area && <path d={area} fill={`url(#${id})`} />}
            {n > 1 && <path d={line} fill={'none'} stroke={color} strokeWidth={2} vectorEffect={'non-scaling-stroke'} strokeLinejoin={'round'} />}
        </svg>
    );
};

export default () => {
    const status = ServerContext.useStoreState((s) => s.status.value);
    const limits = ServerContext.useStoreState((s) => s.server.data!.limits);

    const cpu = useRef<number[]>([]);
    const mem = useRef<number[]>([]);
    const din = useRef<number[]>([]);
    const dout = useRef<number[]>([]);
    const prev = useRef<{ tx: number; rx: number }>({ tx: -1, rx: -1 });
    const [, bump] = useState(0);
    const [cur, setCur] = useState<{ cpu: number; mem: number; disk: number; up: number; in: number; out: number }>(
        { cpu: 0, mem: 0, disk: 0, up: 0, in: 0, out: 0 }
    );

    useWebsocketEvent(SocketEvent.STATS, (raw: string) => {
        let v: any;
        try { v = JSON.parse(raw); } catch (e) { return; }
        const inRate = prev.current.rx < 0 ? 0 : Math.max(0, v.network.rx_bytes - prev.current.rx);
        const outRate = prev.current.tx < 0 ? 0 : Math.max(0, v.network.tx_bytes - prev.current.tx);
        prev.current = { tx: v.network.tx_bytes, rx: v.network.rx_bytes };
        const push = (a: React.MutableRefObject<number[]>, x: number) => { a.current.push(x); if (a.current.length > CAP) a.current.shift(); };
        push(cpu, v.cpu_absolute);
        push(mem, Math.floor(v.memory_bytes / 1048576));
        push(din, inRate);
        push(dout, outRate);
        setCur({ cpu: v.cpu_absolute, mem: v.memory_bytes, disk: v.disk_bytes, up: v.uptime || 0, in: inRate, out: outRate });
        bump((x) => x + 1);
    });

    const memLimit = limits.memory ? limits.memory * 1048576 : 0;
    const diskLimit = limits.disk ? limits.disk * 1048576 : 0;
    const cpuLimit = limits.cpu || 0;
    const memPct = memLimit ? Math.round((cur.mem / memLimit) * 100) : 0;
    const diskPct = diskLimit ? Math.round((cur.disk / diskLimit) * 100) : 0;
    const cpuPct = cpuLimit ? Math.round((cur.cpu / cpuLimit) * 100) : Math.round(cur.cpu);

    const off = status === 'offline' || status === undefined;
    const netMax = Math.max(1, ...din.current, ...dout.current);

    const tiles = [
        { k: 'cpu', label: 'CPU', value: cur.cpu.toFixed(1) + '%', sub: cpuLimit ? `limit ${cpuLimit}%` : 'unlimited', pct: cpuPct, data: cpu.current, max: cpuLimit || Math.max(1, ...cpu.current), color: '#ffcf9e' },
        { k: 'mem', label: 'Memory', value: fmtBytes(cur.mem), sub: memLimit ? `of ${fmtBytes(memLimit)}` : 'unlimited', pct: memPct, data: mem.current, max: memLimit / 1048576, color: '#f3a9c0' },
        { k: 'disk', label: 'Disk', value: fmtBytes(cur.disk), sub: diskLimit ? `of ${fmtBytes(diskLimit)}` : 'unlimited', pct: diskPct, data: [], max: 0, color: '#a9d4f3' },
        { k: 'net', label: 'Network', value: fmtRate(cur.in + cur.out), sub: `↓ ${fmtRate(cur.in)} · ↑ ${fmtRate(cur.out)}`, pct: 0, data: din.current, max: netMax, color: '#aef3c8' },
    ];

    return (
        <ServerContentBlock title={'Performance'}>
            <div className={'vic-vc vic-pf'}>
                {off && <div className={'vic-vc-card vic-pf-off'}>The server is offline. Live performance appears here once it is running.</div>}

                <div className={'vic-pf-tiles'}>
                    {tiles.map((t) => (
                        <div key={t.k} className={'vic-vc-card vic-pf-tile'}>
                            <div className={'vic-pf-tile-h'}><small>{t.label}</small>{t.pct > 0 && <em className={t.pct >= 90 ? 'hot' : ''}>{t.pct}%</em>}</div>
                            <b>{off ? '—' : t.value}</b>
                            <span>{t.sub}</span>
                            {t.k === 'disk'
                                ? <div className={'vic-pf-barwrap'}><i style={{ width: Math.min(100, diskPct) + '%' }} /></div>
                                : <Spark data={off ? [] : t.data} max={t.max} color={t.color} h={40} />}
                        </div>
                    ))}
                </div>

                <div className={'vic-pf-charts'}>
                    <div className={'vic-vc-card'}>
                        <div className={'vic-vc-h'}><h3>CPU load</h3><span className={'vic-pf-now'}>{off ? '—' : cur.cpu.toFixed(1) + '%'}</span></div>
                        <Spark data={off ? [] : cpu.current} max={cpuLimit || Math.max(1, ...cpu.current)} color={'#ffcf9e'} h={120} />
                    </div>
                    <div className={'vic-vc-card'}>
                        <div className={'vic-vc-h'}><h3>Memory</h3><span className={'vic-pf-now'}>{off ? '—' : fmtBytes(cur.mem)}</span></div>
                        <Spark data={off ? [] : mem.current} max={memLimit / 1048576} color={'#f3a9c0'} h={120} />
                    </div>
                    <div className={'vic-vc-card'}>
                        <div className={'vic-vc-h'}><h3>Network in</h3><span className={'vic-pf-now'}>{off ? '—' : fmtRate(cur.in)}</span></div>
                        <Spark data={off ? [] : din.current} max={netMax} color={'#aef3c8'} h={120} />
                    </div>
                    <div className={'vic-vc-card'}>
                        <div className={'vic-vc-h'}><h3>Network out</h3><span className={'vic-pf-now'}>{off ? '—' : fmtRate(cur.out)}</span></div>
                        <Spark data={off ? [] : dout.current} max={netMax} color={'#a9d4f3'} h={120} />
                    </div>
                </div>

                <div className={'vic-vc-card vic-pf-foot'}>
                    <div><small>Uptime</small><b>{off ? '—' : fmtUptime(cur.up)}</b></div>
                    <div><small>Status</small><b style={{ textTransform: 'capitalize' }}>{status || 'offline'}</b></div>
                    <p>Crash and out-of-memory alerts are sent to Discord automatically by the panel.</p>
                </div>
            </div>
        </ServerContentBlock>
    );
};
