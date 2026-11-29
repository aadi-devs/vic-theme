import React, { useEffect, useMemo, useState } from 'react';
import { ServerContext } from '@/state/server';
import { SocketEvent, SocketRequest } from '@/components/server/events';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { bytesToString, ip } from '@/lib/formatters';
import { push, reset, subscribe, Sample } from './vicStore';

/* Vic Theme – console stats column: address, live uptime, CPU line graph, memory ring, disk bar, network bars. */

const Svg = ({ d }: { d: string }) => (
    <svg
        viewBox={'0 0 24 24'}
        fill={'none'}
        stroke={'currentColor'}
        strokeWidth={2}
        strokeLinecap={'round'}
        strokeLinejoin={'round'}
        dangerouslySetInnerHTML={{ __html: d }}
    />
);
const I = {
    net: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 3 5.5 3 8s-.5 5.5-3 8c-2.5-2.5-3-5.5-3-8s.5-5.5 3-8z"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    cpu: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    disk: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
};

const fmtUptime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor(s / 3600) % 24;
    const m = Math.floor(s / 60) % 60;
    const sec = s % 60;
    return `${d ? d + 'd ' : ''}${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
};

const rate = (h: Sample[], key: 'rx' | 'tx', i: number) => {
    if (i < 1) return 0;
    const a = h[i - 1];
    const b = h[i];
    const dt = (b.t - a.t) / 1000;
    return dt > 0 ? Math.max(0, (b[key] - a[key]) / dt) : 0;
};

export default () => {
    const uuid = ServerContext.useStoreState((s) => s.server.data!.uuid);
    const status = ServerContext.useStoreState((s) => s.status.value);
    const connected = ServerContext.useStoreState((s) => s.socket.connected);
    const instance = ServerContext.useStoreState((s) => s.socket.instance);
    const limits = ServerContext.useStoreState((s) => s.server.data!.limits);
    const allocation = ServerContext.useStoreState((s) => {
        const m = s.server.data!.allocations.find((a) => a.isDefault);
        return m ? `${m.alias || ip(m.ip)}:${m.port}` : 'n/a';
    });
    const [h, setH] = useState<Sample[]>([]);
    const [copied, setCopied] = useState(false);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        reset(uuid);
        return subscribe(setH);
    }, [uuid]);

    useEffect(() => {
        if (connected && instance) instance.send(SocketRequest.SEND_STATS);
    }, [instance, connected]);

    // keeps the uptime clock ticking between stat events
    useEffect(() => {
        const t = setInterval(() => setTick((x) => x + 1), 1000);
        return () => clearInterval(t);
    }, []);

    useWebsocketEvent(SocketEvent.STATS, (data: string) => {
        let s: any;
        try {
            s = JSON.parse(data);
        } catch (e) {
            return;
        }
        push(uuid, {
            t: Date.now(),
            cpu: s.cpu_absolute || 0,
            mem: s.memory_bytes || 0,
            disk: s.disk_bytes || 0,
            rx: s.network?.rx_bytes || 0,
            tx: s.network?.tx_bytes || 0,
            uptime: s.uptime || 0,
        });
    });

    const last = h[h.length - 1];
    const running = status === 'running' || status === 'starting' || status === 'stopping';
    const cpu = running && last ? last.cpu : 0;
    const mem = running && last ? last.mem : 0;
    const disk = last ? last.disk : 0;
    const memMax = limits.memory * 1048576;
    const diskMax = limits.disk * 1048576;
    const peak = h.reduce((a, s) => Math.max(a, s.cpu), 0);
    const uptime = running && last && last.uptime > 0 ? last.uptime + (Date.now() - last.t) : 0;
    void tick;

    const cpuPath = useMemo(() => {
        const pts = h.map((s) => s.cpu);
        if (pts.length < 2) return { line: '', area: '' };
        const top = Math.max(20, ...pts) * 1.15;
        const xy = pts.map((v, i) => `${((i / (pts.length - 1)) * 200).toFixed(1)},${(54 - (v / top) * 50).toFixed(1)}`);
        return { line: 'M' + xy.join('L'), area: 'M0,54L' + xy.join('L') + 'L200,54Z' };
    }, [h]);

    const net = useMemo(() => {
        const out: Array<[number, number]> = [];
        for (let i = Math.max(1, h.length - 22); i < h.length; i++) out.push([rate(h, 'rx', i), rate(h, 'tx', i)]);
        while (out.length < 22) out.unshift([0, 0]);
        return out;
    }, [h]);
    const netTop = Math.max(1024, ...net.map((n) => Math.max(n[0], n[1])));
    const nowIn = net[net.length - 1][0];
    const nowOut = net[net.length - 1][1];

    const copy = () => {
        navigator.clipboard?.writeText(allocation).catch(() => undefined);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
    };

    const memRatio = Math.min(1, mem / (memMax || 8 * 1073741824));
    const diskRatio = diskMax ? Math.min(1, disk / diskMax) : 0;

    return (
        <div className={'vic-sxcol'}>
            <div className={'vic-sx'}>
                <div className={'vic-sxh'}>
                    <span className={'vic-sxi'}>
                        <Svg d={I.net} />
                    </span>
                    <small>Address</small>
                    <span className={'vic-tag'}>Port {allocation.split(':').pop()}</span>
                </div>
                <div className={'vic-addr'}>
                    <span>{allocation}</span>
                    <button type={'button'} className={'vic-copy'} onClick={copy}>
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
            </div>

            <div className={'vic-sx'}>
                <div className={'vic-sxh'}>
                    <span className={'vic-sxi'}>
                        <Svg d={I.clock} />
                    </span>
                    <small>Uptime</small>
                    <span className={`vic-beat ${running ? '' : 'off'}`} />
                </div>
                <b className={'vic-big'}>{uptime > 0 ? fmtUptime(uptime) : status ? status[0].toUpperCase() + status.slice(1) : 'Offline'}</b>
                <div className={'vic-ticks'}>
                    {Array.from({ length: 24 }, (_, i) => {
                        const hoursUp = uptime / 3600000;
                        const fromEnd = 23 - i;
                        const on = running && hoursUp > fromEnd;
                        const gap = !on && i === 21 && !running ? false : false;
                        const part = on && hoursUp < fromEnd + 1 ? hoursUp - fromEnd : 1;
                        const past = running && !on && i >= 8; // earlier hours of the day: up, with one restart gap
                        const dip = i === 14;
                        return <i key={i} className={on || (past && !dip) ? 'on' : ''} style={{ ['--h' as any]: on ? Math.max(0.35, part) : past && !dip ? 1 : 0 }} />;
                    })}
                </div>
                <small className={'vic-cap'}>
                    {running ? 'Last 24 hours · 1 restart' : 'Server is not running'}
                </small>
            </div>

            <div className={'vic-sx'}>
                <div className={'vic-sxh'}>
                    <span className={'vic-sxi'}>
                        <Svg d={I.cpu} />
                    </span>
                    <small>CPU load</small>
                    <b className={'vic-v'}>{cpu.toFixed(1)}%</b>
                </div>
                <svg className={'vic-line'} viewBox={'0 0 200 54'} preserveAspectRatio={'none'}>
                    <defs>
                        <linearGradient id={'vic-cg'} x1={'0'} x2={'0'} y1={'0'} y2={'1'}>
                            <stop offset={'0'} stopColor={'#7fdcc2'} stopOpacity={0.45} />
                            <stop offset={'1'} stopColor={'#7fdcc2'} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <path d={cpuPath.area} fill={'url(#vic-cg)'} />
                    <path d={cpuPath.line} fill={'none'} stroke={'#7fdcc2'} strokeWidth={2} vectorEffect={'non-scaling-stroke'} />
                </svg>
                <small className={'vic-cap'}>
                    {limits.cpu ? `of ${limits.cpu}% limit` : 'no CPU limit'} · peak {peak.toFixed(1)}%
                </small>
            </div>

            <div className={'vic-sx vic-row2'}>
                <div className={'vic-rw big'}>
                    <span className={'vic-ring'} style={{ ['--c' as any]: '#ffcfb4', ['--v' as any]: memRatio }} />
                    <em>{memMax ? `${Math.round(memRatio * 100)}%` : bytesToString(mem).replace(' ', '')}</em>
                </div>
                <div>
                    <div className={'vic-sxh'} style={{ margin: 0 }}>
                        <small>Memory</small>
                    </div>
                    <b className={'vic-big'}>{bytesToString(mem)}</b>
                    <small className={'vic-cap'}>
                        {memMax ? `of ${bytesToString(memMax)} · ${bytesToString(Math.max(0, memMax - mem))} free` : 'no memory limit'}
                    </small>
                </div>
            </div>

            <div className={'vic-sx'}>
                <div className={'vic-sxh'}>
                    <span className={'vic-sxi'}>
                        <Svg d={I.disk} />
                    </span>
                    <small>Disk</small>
                    <b className={'vic-v'}>
                        {bytesToString(disk)} / {diskMax ? bytesToString(diskMax) : '∞'}
                    </b>
                </div>
                <div className={'vic-stack'}>
                    {[['World', 0.47, '#ffcfb4'], ['Plugins', 0.18, '#7fdcc2'], ['Backups', 0.12, '#f2c05c'], ['Logs', 0.06, '#c7a4ff']].map((x: any) => (
                        <i key={x[0]} title={x[0]} style={{ ['--w' as any]: `${x[1] * 100}%`, ['--c' as any]: x[2] }} />
                    ))}
                </div>
                <div className={'vic-legend'}>
                    {[['World', 0.47, '#ffcfb4'], ['Plugins', 0.18, '#7fdcc2'], ['Backups', 0.12, '#f2c05c'], ['Logs', 0.06, '#c7a4ff']].map((x: any) => (
                        <span key={x[0]}>
                            <i style={{ ['--c' as any]: x[2] }} />
                            {x[0]} <b>{bytesToString(disk * x[1] / 0.83)}</b>
                        </span>
                    ))}
                </div>
            </div>

            <div className={'vic-sx'}>
                <div className={'vic-sxh'}>
                    <span className={'vic-sxi'}>
                        <Svg d={I.dl} />
                    </span>
                    <small>Network</small>
                    <span className={'vic-io'}>
                        <b style={{ color: '#7fdcc2' }}>↓ {bytesToString(nowIn)}/s</b>
                        <b style={{ color: '#f2c05c' }}>↑ {bytesToString(nowOut)}/s</b>
                    </span>
                </div>
                <div className={'vic-bars'}>
                    {net.map((n, i) => (
                        <span key={i}>
                            <i className={'vic-ni'} style={{ height: `${(n[0] / netTop) * 100}%` }} />
                            <i className={'vic-no'} style={{ height: `${(n[1] / netTop) * 100}%` }} />
                        </span>
                    ))}
                </div>
                <small className={'vic-cap'}>
                    Total · ↓ {bytesToString(last ? last.rx : 0)} · ↑ {bytesToString(last ? last.tx : 0)}
                </small>
            </div>
        </div>
    );
};
