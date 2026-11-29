import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import getServers from '@/api/getServers';
import getServerResourceUsage, { ServerStats } from '@/api/server/getServerResourceUsage';
import { Server } from '@/api/server/getServer';
import { usePersistedState } from '@/plugins/usePersistedState';
import { bytesToString, ip } from '@/lib/formatters';

/* Vic Theme – dashboard: greeting, live summary tiles, filter, card/list switch and glass server cards. */

type Filter = 'all' | 'on' | 'off';
const GLOW: Record<string, string> = { on: '#7fdcc2', off: '#ff967c', start: '#f2c05c' };

const stateOf = (server: Server, stats?: ServerStats): 'on' | 'off' | 'start' => {
    if (server.status === 'suspended' || server.isTransferring || server.status === 'installing') return 'start';
    if (!stats) return 'start';
    if (stats.isSuspended) return 'off';
    if (stats.status === 'running') return 'on';
    if (stats.status === 'starting' || stats.status === 'stopping') return 'start';
    return 'off';
};

const label = (s: 'on' | 'off' | 'start', server: Server) =>
    server.status === 'suspended'
        ? 'Suspended'
        : server.status === 'installing'
        ? 'Installing'
        : server.isTransferring
        ? 'Transferring'
        : s === 'on'
        ? 'Online'
        : s === 'off'
        ? 'Offline'
        : 'Starting';

const gib = (bytes: number) => bytes / 1073741824;
const fmt = (n: number) => (n >= 100 ? n.toFixed(0) : n.toFixed(1));

const greeting = () => {
    const h = new Date().getHours();
    return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const Count = ({ value, unit = '', decimals = 0 }: { value: number; unit?: string; decimals?: number }) => {
    const [shown, setShown] = useState(0);
    const from = useRef(0);
    useEffect(() => {
        const start = performance.now();
        const a = from.current;
        let raf = 0;
        const step = (now: number) => {
            const t = Math.min(1, (now - start) / 900);
            const v = a + (value - a) * (1 - Math.pow(1 - t, 3));
            setShown(v);
            if (t < 1) raf = requestAnimationFrame(step);
            else from.current = value;
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [value]);
    return (
        <>
            {shown.toFixed(decimals)}
            {unit}
        </>
    );
};

const Tile = ({
    title,
    icon,
    value,
    unit,
    decimals,
    caption,
    ratio,
    hero,
}: {
    title: string;
    icon: string;
    value: number;
    unit?: string;
    decimals?: number;
    caption: string;
    ratio: number;
    hero?: boolean;
}) => {
    const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    return (
        <div className={`vic-m${hero ? ' hero' : ''}`} onPointerMove={onMove}>
            <div className={'vic-mh'}>
                {title}
                <span className={'vic-mi'}>
                    <svg viewBox={'0 0 24 24'} dangerouslySetInnerHTML={{ __html: icon }} />
                </span>
            </div>
            <div className={'vic-mv'}>
                <Count value={value} unit={unit} decimals={decimals} />
            </div>
            <div className={'vic-mc'}>{caption}</div>
            <div className={'vic-mb'} style={{ ['--p' as any]: Math.max(0, Math.min(1, ratio)) }}>
                <i />
            </div>
        </div>
    );
};

const Gauge = ({ label, used, max, text, color, scale: refMax }: { label: string; scale?: number; used: number; max: number; text: string; color: string }) => {
    const base = max > 0 ? max : refMax || 1;
    const ratio = Math.min(1, used / base);
    const [v, setV] = useState(0);
    useEffect(() => {
        const t = setTimeout(() => setV(ratio), 60);
        return () => clearTimeout(t);
    }, [ratio]);
    return (
        <div className={'vic-gauge'}>
            <span className={'vic-rw'}>
                <span className={'vic-ring'} style={{ ['--c' as any]: color, ['--v' as any]: v }} />
                <em>{max > 0 || label === 'CPU' ? `${Math.round(label === 'CPU' && !max ? used : ratio * 100)}%` : `${fmt(gib(used))}G`}</em>
            </span>
            <div>
                <small>{label}</small>
                <b>{text}</b>
            </div>
        </div>
    );
};

const ICON = {
    check: '<path d="M5 12l4 4 10-10"/>',
    mem: '<rect x="4" y="7" width="16" height="10" rx="2"/><path d="M8 7v10M12 7v10M16 7v10"/>',
    cpu: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    disk: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};

const Svg = ({ d, className }: { d: string; className?: string }) => (
    <svg
        className={className}
        viewBox={'0 0 24 24'}
        fill={'none'}
        stroke={'currentColor'}
        strokeWidth={1.9}
        strokeLinecap={'round'}
        strokeLinejoin={'round'}
        dangerouslySetInnerHTML={{ __html: d }}
    />
);

const ServerCard = ({ server, stats, index, other }: { server: Server; stats?: ServerStats; index: number; other: boolean }) => {
    const s = stateOf(server, stats);
    const alloc = server.allocations.find((a) => a.isDefault);
    const address = alloc ? `${alloc.alias || ip(alloc.ip)}:${alloc.port}` : '—';
    const [copied, setCopied] = useState(false);
    const memMax = server.limits.memory * 1048576;
    const diskMax = server.limits.disk * 1048576;
    const mem = stats ? stats.memoryUsageInBytes : 0;
    const disk = stats ? stats.diskUsageInBytes : 0;
    const cpu = stats ? stats.cpuUsagePercent : 0;
    const copy = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard?.writeText(address).catch(() => undefined);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
    };
    const uptime = stats && stats.uptime > 0 ? stats.uptime / 1000 : 0;
    const up =
        uptime > 0
            ? `Up ${Math.floor(uptime / 86400) > 0 ? Math.floor(uptime / 86400) + 'd ' : ''}${Math.floor(uptime / 3600) % 24}h ${
                  Math.floor(uptime / 60) % 60
              }m`
            : 'Stopped';
    return (
        <Link
            to={`/server/${server.id}`}
            className={'vic-sv'}
            data-s={s}
            style={{ ['--glow' as any]: GLOW[s], animationDelay: `${index * 70}ms` }}
        >
            <div className={'vic-st'}>
                <span className={'vic-egg'}>
                    <Svg d={ICON.server} />
                </span>
                <div>
                    <b>{server.name}</b>
                    <small>{server.description || server.node}</small>
                </div>
                <span className={'vic-badge'} style={{ ['--c' as any]: GLOW[s] }}>
                    <i />
                    {label(s, server)}
                </span>
            </div>
            <div className={'vic-addr'}>
                <span>{address}</span>
                <button type={'button'} className={'vic-copy'} onClick={copy}>
                    {copied ? 'Copied' : 'Copy'}
                </button>
            </div>
            <div className={'vic-gauges'}>
                <Gauge
                    label={'CPU'} scale={100}
                    used={cpu}
                    max={server.limits.cpu}
                    text={`${fmt(cpu)}%${server.limits.cpu ? ` of ${server.limits.cpu}` : ''}`}
                    color={'#7fdcc2'}
                />
                <Gauge
                    label={'Memory'} scale={8 * 1073741824}
                    used={mem}
                    max={memMax}
                    text={`${fmt(gib(mem))} / ${memMax ? fmt(gib(memMax)) : '∞'} G`}
                    color={'#ffcfb4'}
                />
                <Gauge
                    label={'Disk'} scale={50 * 1073741824}
                    used={disk}
                    max={diskMax}
                    text={`${fmt(gib(disk))} / ${diskMax ? fmt(gib(diskMax)) : '∞'} G`}
                    color={'#f2c05c'}
                />
            </div>
            <div className={'vic-foot'}>
                <span className={'vic-lb'}>
                    <span className={'vic-badge'} style={{ ['--c' as any]: GLOW[s] }}>
                        <i />
                        {label(s, server)}
                    </span>
                </span>
                <span>
                    {up} · {server.node}
                    {other ? ' · not yours' : ''}
                </span>
                <span className={'vic-open'}>
                    Manage <Svg d={ICON.arrow} />
                </span>
            </div>
        </Link>
    );
};

export default () => {
    const user = useStoreState((state: ApplicationStore) => state.user.data!);
    const [showAll, setShowAll] = usePersistedState<boolean>(`${user.uuid}:show_all_servers`, false);
    const [layout, setLayout] = usePersistedState<'cards' | 'list'>(`${user.uuid}:vic_layout`, 'cards');
    const [filter, setFilter] = useState<Filter>('all');
    const [servers, setServers] = useState<Server[] | null>(null);
    const [stats, setStats] = useState<Record<string, ServerStats>>({});
    const [error, setError] = useState(false);
    const others = !!(showAll && user.rootAdmin);
    const seg = useRef<HTMLDivElement>(null);

    // Load every page of servers (50 per page, up to 20 pages).
    useEffect(() => {
        let alive = true;
        setServers(null);
        (async () => {
            const all: Server[] = [];
            for (let page = 1; page <= 20; page++) {
                const result = await getServers({ page, type: others ? 'admin' : undefined });
                all.push(...result.items);
                if (result.pagination.currentPage >= result.pagination.totalPages) break;
            }
            if (alive) setServers(all);
        })().catch(() => alive && (setError(true), setServers([])));
        return () => {
            alive = false;
        };
    }, [others]);

    // Live resource usage, refreshed every 20s like the stock list.
    useEffect(() => {
        if (!servers || !servers.length) return;
        let alive = true;
        const load = () =>
            servers.forEach((s) =>
                getServerResourceUsage(s.uuid)
                    .then((r) => alive && setStats((prev) => ({ ...prev, [s.uuid]: r })))
                    .catch(() => undefined)
            );
        load();
        const timer = setInterval(load, 20000);
        return () => {
            alive = false;
            clearInterval(timer);
        };
    }, [servers]);

    const states = useMemo(
        () => (servers || []).map((s) => ({ s, st: stateOf(s, stats[s.uuid]) })),
        [servers, stats]
    );
    const online = states.filter((x) => x.st !== 'off');
    const memUsed = (servers || []).reduce((a, s) => a + (stats[s.uuid]?.memoryUsageInBytes || 0), 0);
    const memMax = (servers || []).reduce((a, s) => a + s.limits.memory * 1048576, 0);
    const diskUsed = (servers || []).reduce((a, s) => a + (stats[s.uuid]?.diskUsageInBytes || 0), 0);
    const diskMax = (servers || []).reduce((a, s) => a + s.limits.disk * 1048576, 0);
    const running = online.filter((x) => stats[x.s.uuid]);
    const cpuAvg = running.length
        ? running.reduce((a, x) => a + (stats[x.s.uuid]?.cpuUsagePercent || 0), 0) / running.length
        : 0;
    const visible = states.filter((x) => (filter === 'all' ? true : filter === 'on' ? x.st !== 'off' : x.st === 'off'));

    // sliding pill in the filter
    useEffect(() => {
        const el = seg.current;
        if (!el) return;
        const b = el.querySelector<HTMLElement>('button[aria-pressed="true"]');
        const p = el.querySelector<HTMLElement>('.vic-pill');
        if (b && p) {
            p.style.width = `${b.offsetWidth}px`;
            p.style.transform = `translateX(${b.offsetLeft}px)`;
        }
    }, [filter, servers]);


    return (
        <div className={'vic-dash'}>
            <div className={'vic-head'}>
                <div>
                    <h1>
                        {greeting()}, {user.username}
                    </h1>
                    <p>
                        {servers ? servers.length : '…'} servers {others ? 'on the panel' : 'on your account'} ·{' '}
                        {online.length} running right now
                    </p>
                </div>
                <div className={'vic-seg'} ref={seg} role={'group'} aria-label={'Filter servers'}>
                    <span className={'vic-pill'} />
                    {(['all', 'on', 'off'] as Filter[]).map((f) => (
                        <button key={f} type={'button'} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                            {f === 'all' ? 'All' : f === 'on' ? 'Online' : 'Offline'}
                        </button>
                    ))}
                </div>
            </div>

            <section className={'vic-sum'}>
                <Tile
                    hero
                    title={'Servers online'}
                    icon={ICON.check}
                    value={online.length}
                    caption={`of ${servers ? servers.length : 0} total`}
                    ratio={servers && servers.length ? online.length / servers.length : 0}
                />
                <Tile
                    title={'Memory in use'}
                    icon={ICON.mem}
                    value={gib(memUsed)}
                    unit={' GiB'}
                    decimals={1}
                    caption={memMax ? `of ${fmt(gib(memMax))} GiB allocated` : 'no memory limits set'}
                    ratio={memMax ? memUsed / memMax : 0}
                />
                <Tile
                    title={'Average CPU'}
                    icon={ICON.cpu}
                    value={cpuAvg}
                    unit={'%'}
                    decimals={1}
                    caption={'across running servers'}
                    ratio={cpuAvg / 100}
                />
                <Tile
                    title={'Disk used'}
                    icon={ICON.disk}
                    value={gib(diskUsed)}
                    unit={' GiB'}
                    decimals={1}
                    caption={diskMax ? `of ${fmt(gib(diskMax))} GiB` : bytesToString(diskUsed)}
                    ratio={diskMax ? diskUsed / diskMax : 0}
                />
            </section>

            <div className={'vic-bar'}>
                <h2>{others ? "Other users' servers" : 'Your servers'}</h2>
                <div className={'vic-row'}>
                    {user.rootAdmin && (
                        <button
                            type={'button'}
                            className={'vic-tog'}
                            aria-pressed={others}
                            onClick={() => setShowAll(!showAll)}
                        >
                            <span className={'vic-sw'} />
                            Show other users' servers
                        </button>
                    )}
                    <div className={'vic-viewsw'} role={'group'} aria-label={'Layout'}>
                        <button
                            type={'button'}
                            aria-pressed={layout !== 'list'}
                            aria-label={'Card layout'}
                            onClick={() => setLayout('cards')}
                        >
                            <Svg d={ICON.grid} />
                        </button>
                        <button
                            type={'button'}
                            aria-pressed={layout === 'list'}
                            aria-label={'List layout'}
                            onClick={() => setLayout('list')}
                        >
                            <Svg d={ICON.list} />
                        </button>
                    </div>
                </div>
            </div>

            <div className={`vic-grid${layout === 'list' ? ' list' : ''}`}>
                {!servers ? (
                    <p className={'vic-empty'}>Loading servers…</p>
                ) : error ? (
                    <p className={'vic-empty'}>Servers couldn't be loaded. Refresh to try again.</p>
                ) : visible.length ? (
                    visible.map((x, i) => (
                        <ServerCard
                            key={x.s.uuid}
                            server={x.s}
                            stats={stats[x.s.uuid]}
                            index={i}
                            other={others}
                        />
                    ))
                ) : (
                    <p className={'vic-empty'}>
                        {others ? 'There are no other servers to display.' : 'No servers match.'}
                    </p>
                )}
            </div>
        </div>
    );
};
