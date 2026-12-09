import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';

/*
 * Vic Theme – liquid dock.
 * A floating, icon-only navigation pill. A single drop of liquid moves straight
 * from the old icon to the clicked one (no trailing tail, no overshoot).
 *
 * It never hard-codes server pages: it mirrors the links Pterodactyl already
 * renders in #SubNavigation, so permissions and links added by other Blueprint
 * extensions keep working exactly as in the stock panel.
 */

type Item = { key: string; label: string; href?: string; icon: string; action?: 'logout' | 'external' };

const ICONS: Record<string, string> = {
    home: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    account: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>',
    api: '<path d="M8 9l-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/>',
    ssh: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
    activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    admin: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    console: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 10 3 2-3 2M12 15h5"/>',
    files: '<path d="M4 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
    databases:
        '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3 3 7 3s7-1.3 7-3"/>',
    schedules: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.8.8 2.8 2.6 3 5.2"/>',
    backups: '<path d="M4 7h16v4H4zM5 11v8h14v-8M10 15h4"/>',
    network:
        '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 3 5.5 3 8s-.5 5.5-3 8c-2.5-2.5-3-5.5-3-8s.5-5.5 3-8z"/>',
    startup: '<path d="M8 5v14l11-7z"/>',
    plugins: '<path d="M10 3h4v3a2 2 0 104 0h3v4h-3a2 2 0 100 4h3v4h-4a2 2 0 10-4 0H6v-4H3a2 2 0 100-4h3V3z"/>',
    performance: '<path d="M3 12a9 9 0 0118 0"/><path d="M12 12l5-3"/><circle cx="12" cy="12" r="1.6"/>',
    players: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h2M14 9h2M9 14h6"/>',
    import: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
    versions: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    settings:
        '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    extra: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
};

const SERVER_PAGES = ['files', 'databases', 'schedules', 'users', 'backups', 'network', 'startup', 'performance', 'plugins', 'players', 'versions', 'import', 'settings', 'activity'];

const iconFor = (href: string): string => {
    if (href.startsWith('/admin')) return 'admin';
    if (/^\/server\/[^/]+\/?$/.test(href)) return 'console';
    const server = href.match(/^\/server\/[^/]+\/([^/]+)/);
    if (server) return SERVER_PAGES.includes(server[1]) ? server[1] : 'extra';
    if (href === '/account') return 'account';
    if (href === '/account/api') return 'api';
    if (href === '/account/ssh') return 'ssh';
    if (href === '/account/activity') return 'activity';
    return 'extra';
};

const pathOf = (a: HTMLAnchorElement) => {
    try {
        return new URL(a.href, window.location.origin).pathname.replace(/\/$/, '') || '/';
    } catch (e) {
        return a.getAttribute('href') || '/';
    }
};

const readItems = (pathname: string): Item[] => {
    const sub = Array.from(document.querySelectorAll<HTMLAnchorElement>('#SubNavigation a[href]'));
    const items: Item[] = [];
    const inServer = pathname.startsWith('/server/');

    if (inServer) {
        items.push({ key: 'back', label: 'All servers', href: '/', icon: 'back' });
        items.push({ key: 'sep1', label: '', icon: '' });
        sub.forEach((a) => {
            const href = pathOf(a);
            items.push({ key: href, label: (a.textContent || '').trim() || (href.startsWith('/admin') ? 'Manage in admin' : 'Page'), href, icon: iconFor(href), action: href.startsWith('/admin') ? 'external' : undefined });
        });
        return items;
    }

    const base: Item[] = [
        { key: '/', label: 'Servers', href: '/', icon: 'home' },
        { key: '/account', label: 'Account', href: '/account', icon: 'account' },
        { key: '/account/api', label: 'API credentials', href: '/account/api', icon: 'api' },
        { key: '/account/ssh', label: 'SSH keys', href: '/account/ssh', icon: 'ssh' },
        { key: '/account/activity', label: 'Activity', href: '/account/activity', icon: 'activity' },
    ];
    // Account links added by other extensions show up too.
    sub.forEach((a) => {
        const href = pathOf(a);
        if (!base.some((b) => b.href === href)) {
            base.push({ key: href, label: (a.textContent || '').trim() || 'Page', href, icon: iconFor(href) });
        }
    });
    items.push(...base, { key: 'sep1', label: '', icon: '' });
    if (document.getElementById('NavigationAdmin')) {
        items.push({ key: 'admin', label: 'Admin area', href: '/admin', icon: 'admin', action: 'external' });
    }
    items.push({ key: 'logout', label: 'Sign out', icon: 'logout', action: 'logout' });
    return items;
};

const activeKey = (items: Item[], pathname: string): string | null => {
    let best: Item | null = null;
    items.forEach((i) => {
        if (!i.href || i.action || i.key === 'back') return;
        const hit = pathname === i.href || (i.href !== '/' && pathname.startsWith(i.href + '/'));
        if (hit && (!best || (i.href as string).length > (best.href as string).length)) best = i;
    });
    return best ? (best as Item).key : null;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default () => {
    const location = useLocation();
    const history = useHistory();
    const [items, setItems] = useState<Item[]>(() => readItems(location.pathname));
    const dock = useRef<HTMLElement>(null);
    const drop = useRef<SVGPathElement>(null);
    const pos = useRef<{ x: number; y: number } | null>(null);
    const frame = useRef(0);

    // Re-read links whenever the route changes or Pterodactyl re-renders its sub navigation.
    useEffect(() => {
        let raf = 0;
        let last = '';
        const scan = () => {
            const next = readItems(window.location.pathname);
            const sig = next.map((i) => i.key + i.label).join('|');
            if (sig !== last) {
                last = sig;
                setItems(next);
            }
        };
        scan();
        const observer = new MutationObserver(() => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(scan);
        });
        observer.observe(document.body, { childList: true, subtree: true });
        return () => {
            observer.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [location.pathname]);

    const current = activeKey(items, location.pathname);

    const draw = (x: number, y: number, ux: number, uy: number, stretch: number, size: number) => {
        const R = size / 2 - 2;
        const L = R * stretch;
        const r = R * (1 - stretch * 0.18);
        const nx = -uy * r;
        const ny = ux * r;
        const hx = x + ux * L;
        const hy = y + uy * L;
        const tx = x - ux * L;
        const ty = y - uy * L;
        const f = (v: number) => v.toFixed(2);
        drop.current?.setAttribute(
            'd',
            `M${f(tx + nx)},${f(ty + ny)}L${f(hx + nx)},${f(hy + ny)}A${r},${r} 0 0,0 ${f(hx - nx)},${f(hy - ny)}` +
                `L${f(tx - nx)},${f(ty - ny)}A${r},${r} 0 0,0 ${f(tx + nx)},${f(ty + ny)}Z`
        );
    };

    const moveTo = useCallback((instant: boolean) => {
        const target = dock.current?.querySelector<HTMLElement>('.vic-dock-item[data-active="true"]');
        cancelAnimationFrame(frame.current);
        if (!target) {
            drop.current?.setAttribute('d', '');
            pos.current = null;
            return;
        }
        const size = target.offsetWidth;
        const to = { x: target.offsetLeft + size / 2, y: target.offsetTop + target.offsetHeight / 2 };
        if (instant || !pos.current) {
            pos.current = to;
            draw(to.x, to.y, 0, 1, 0, size);
            return;
        }
        const from = { ...pos.current };
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const d = Math.hypot(dx, dy) || 1;
        const duration = Math.min(900, 450 + d * 1.1);
        const amount = Math.min(0.55, d / 240);
        const start = performance.now();
        const step = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const e = ease(t);
            pos.current = { x: from.x + dx * e, y: from.y + dy * e };
            draw(pos.current.x, pos.current.y, dx / d, dy / d, Math.sin(Math.PI * t) * amount, size);
            if (t < 1) frame.current = requestAnimationFrame(step);
        };
        frame.current = requestAnimationFrame(step);
    }, []);

    useLayoutEffect(() => {
        moveTo(false);
    }, [current, items, moveTo]);

    useEffect(() => {
        const onResize = () => moveTo(true);
        window.addEventListener('resize', onResize);
        return () => {
            window.removeEventListener('resize', onResize);
            cancelAnimationFrame(frame.current);
        };
    }, [moveTo]);

    const onClick = (item: Item) => (e: React.MouseEvent) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        if (item.action === 'logout') {
            document.getElementById('NavigationLogout')?.click();
            return;
        }
        if (item.action === 'external' && item.href) {
            window.location.href = item.href;
            return;
        }
        if (item.href && item.href !== location.pathname) history.push(item.href);
    };

    const onMove = (e: React.PointerEvent<HTMLElement>) => {
        const icon = e.currentTarget.querySelector<SVGElement>('.vic-dock-icon');
        if (!icon) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * 7;
        const y = ((e.clientY - r.top) / r.height - 0.5) * 7;
        icon.style.transform = `translate(${x}px, ${y}px) scale(1.1)`;
    };

    const onLeave = (e: React.PointerEvent<HTMLElement>) => {
        const icon = e.currentTarget.querySelector<SVGElement>('.vic-dock-icon');
        if (icon) icon.style.transform = '';
    };

    return (
        <nav className={'vic-dock'} ref={dock} aria-label={'Main navigation'}>
            <svg className={'vic-dock-goo'} aria-hidden={'true'}>
                <defs>
                    <radialGradient id={'vic-drop'} cx={'35%'} cy={'25%'} r={'90%'}>
                        <stop offset={'0'} stopColor={'#ffe9df'} stopOpacity={0.55} />
                        <stop offset={'0.45'} stopColor={'#d68c6e'} stopOpacity={0.7} />
                        <stop offset={'1'} stopColor={'#d68c6e'} stopOpacity={0.45} />
                    </radialGradient>
                </defs>
                <path ref={drop} />
            </svg>
            {items.map((item) =>
                item.icon === '' ? (
                    <span key={item.key} className={'vic-dock-sep'} />
                ) : (
                    <a
                        key={item.key}
                        href={item.href || '#'}
                        className={'vic-dock-item'}
                        data-active={item.key === current ? 'true' : 'false'}
                        aria-label={item.label}
                        aria-current={item.key === current ? 'page' : undefined}
                        onClick={onClick(item)}
                        onPointerMove={onMove}
                        onPointerLeave={onLeave}
                    >
                        <svg
                            className={'vic-dock-icon'}
                            viewBox={'0 0 24 24'}
                            fill={'none'}
                            stroke={'currentColor'}
                            strokeWidth={1.8}
                            strokeLinecap={'round'}
                            strokeLinejoin={'round'}
                            dangerouslySetInnerHTML={{ __html: ICONS[item.icon] || ICONS.extra }}
                        />
                        <span className={'vic-dock-tip'}>{item.label}</span>
                    </a>
                )
            )}
        </nav>
    );
};
