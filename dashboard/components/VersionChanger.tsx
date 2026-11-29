import ReactDOM from 'react-dom';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import http from '@/api/http';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';

/*
 * Vic Theme – Version changer.
 * Pick any server software (Paper, Purpur, Folia, Velocity, BungeeCord, Fabric, Vanilla, …) and any version or build,
 * and install it onto the server in one click. Everything runs through the panel's own client API
 * (power, file pull, delete, write, startup variable) so no Wings change and no backend is needed.
 * Software and version lists come from the public MCJars API.
 */

const API = 'https://mcjars.app/api/v2';

type TypeInfo = { name: string; icon?: string; color?: string; description?: string; categories?: string[]; deprecated?: boolean; experimental?: boolean };
type VersionInfo = { type?: string; supported?: boolean; java?: number; created?: string; builds?: number };
type Build = { id: number; name?: string; buildNumber?: number; versionId?: string; projectVersionId?: string; jarUrl?: string | null; jarSize?: number | null; zipUrl?: string | null; installation?: any[]; created?: string; type?: string };

const FALLBACK: Record<string, TypeInfo> = {
    PAPER: { name: 'Paper', categories: ['servers'] },
    PURPUR: { name: 'Purpur', categories: ['servers'] },
    FOLIA: { name: 'Folia', categories: ['servers'] },
    VANILLA: { name: 'Vanilla', categories: ['servers'] },
    SPIGOT: { name: 'Spigot', categories: ['servers'] },
    FABRIC: { name: 'Fabric', categories: ['modded'] },
    VELOCITY: { name: 'Velocity', categories: ['proxies'] },
    BUNGEECORD: { name: 'BungeeCord', categories: ['proxies'] },
    WATERFALL: { name: 'Waterfall', categories: ['proxies'] },
};

const CATS: Array<[string, string]> = [['all', 'All'], ['servers', 'Servers'], ['proxies', 'Proxies'], ['modded', 'Modded'], ['bedrock', 'Bedrock']];

const fmtSize = (b?: number | null) => (!b ? '' : b > 1048576 ? (b / 1048576).toFixed(1) + ' MiB' : Math.round(b / 1024) + ' KiB');
const fmtDate = (d?: string) => {
    if (!d) return '';
    const t = new Date(d);
    return isNaN(t.getTime()) ? '' : t.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};
const cmpVer = (a: string, b: string) => {
    const pa = a.split(/[.\-]/).map((x) => parseInt(x, 10)), pb = b.split(/[.\-]/).map((x) => parseInt(x, 10));
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const x = isNaN(pa[i]) ? -1 : pa[i] ?? -1, y = isNaN(pb[i]) ? -1 : pb[i] ?? -1;
        if (x !== y) return y - x;
    }
    return 0;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const errMsg = (e: any) => e?.response?.data?.errors?.[0]?.detail || e?.message || 'Something went wrong.';

async function getJson(path: string) {
    const r = await fetch(API + path, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('The version service answered ' + r.status + '.');
    const j = await r.json();
    if (j && j.success === false) throw new Error((j.errors && j.errors[0]) || 'The version service refused the request.');
    return j;
}

const Svg = ({ d }: { d: string }) => (
    <svg viewBox={'0 0 24 24'} fill={'none'} stroke={'currentColor'} strokeWidth={2} strokeLinecap={'round'} strokeLinejoin={'round'} dangerouslySetInnerHTML={{ __html: d }} />
);
const ICO = {
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
    swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
};

type StepState = 'idle' | 'run' | 'done' | 'fail' | 'skip';

export default () => {
    const uuid = ServerContext.useStoreState((s) => s.server.data!.uuid);
    const jarVar = ServerContext.useStoreState((s) => s.server.data!.variables.find((v) => v.envVariable === 'SERVER_JARFILE'));
    const storeKey = 'vic-vc-' + uuid;

    const [types, setTypes] = useState<Record<string, TypeInfo>>({});
    const [loadErr, setLoadErr] = useState('');
    const [cat, setCat] = useState('all');
    const [type, setType] = useState<string>('');
    const [versions, setVers] = useState<Record<string, VersionInfo> | null>(null);
    const [vErr, setVErr] = useState('');
    const [q, setQ] = useState('');
    const [snap, setSnap] = useState(false);
    const [ver, setVer] = useState('');
    const [builds, setBuilds] = useState<Build[] | null>(null);
    const [bErr, setBErr] = useState('');
    const [build, setBuild] = useState<Build | null>(null);

    const [eula, setEula] = useState(true);
    const [restart, setRestart] = useState(true);
    const [wipe, setWipe] = useState(false);
    const [jar, setJar] = useState(jarVar?.serverValue || jarVar?.defaultValue || 'server.jar');

    const [steps, setSteps] = useState<Array<[string, StepState]>>([]);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);
    const [confirm, setConfirm] = useState(false);

    const [installed, setInstalled] = useState<{ label: string; at?: number } | null>(null);
    const alive = useRef(true);
    useEffect(() => () => { alive.current = false; }, []);

    /* what is on the server right now */
    useEffect(() => {
        let saved: any = null;
        try { saved = JSON.parse(localStorage.getItem(storeKey) || 'null'); } catch (e) { /* ignore */ }
        if (saved) setInstalled(saved);
        http.get(`/api/client/servers/${uuid}/files/contents`, { params: { file: '/version_history.json' }, transformResponse: (r) => r, responseType: 'text' })
            .then(({ data }) => {
                const cur = JSON.parse(data).currentVersion as string;
                const mc = /MC:\s*([\d.]+)/.exec(cur);
                if (cur && alive.current) setInstalled((p) => ({ label: mc ? `Paper-family · ${mc[1]}` : cur, at: p?.at }));
            })
            .catch(() => undefined);
    }, [uuid]);

    /* software list */
    const loadTypes = useCallback(() => {
        setLoadErr('');
        getJson('/types')
            .then((j) => {
                const all: Record<string, TypeInfo> = {};
                const src = j.types || {};
                // the API groups types by category; flatten either shape
                Object.keys(src).forEach((k) => {
                    const v = src[k];
                    if (v && typeof v === 'object' && (v as any).name) all[k] = v as TypeInfo;
                    else if (v && typeof v === 'object') Object.keys(v).forEach((kk) => { if ((v as any)[kk]?.name) all[kk] = (v as any)[kk]; });
                });
                if (!Object.keys(all).length) throw new Error('No software returned.');
                if (alive.current) setTypes(all);
            })
            .catch((e) => {
                if (!alive.current) return;
                setTypes(FALLBACK);
                setLoadErr(e.message || 'Could not reach the version service.');
            });
    }, []);
    useEffect(loadTypes, []);

    /* versions of the chosen software */
    useEffect(() => {
        if (!type) return;
        setVers(null); setVErr(''); setVer(''); setBuilds(null); setBuild(null);
        getJson('/builds/' + encodeURIComponent(type))
            .then((j) => alive.current && setVers(j.builds || {}))
            .catch((e) => alive.current && setVErr(e.message));
    }, [type]);

    /* builds of the chosen version */
    useEffect(() => {
        if (!type || !ver) return;
        setBuilds(null); setBErr(''); setBuild(null);
        getJson('/builds/' + encodeURIComponent(type) + '/' + encodeURIComponent(ver))
            .then((j) => {
                if (!alive.current) return;
                const list: Build[] = (j.builds || []).slice().sort((a: Build, b: Build) => (b.buildNumber || b.id) - (a.buildNumber || a.id));
                setBuilds(list);
                setBuild(list[0] || null);
            })
            .catch((e) => alive.current && setBErr(e.message));
    }, [type, ver]);

    const typeKeys = useMemo(() => {
        const keys = Object.keys(types).filter((k) => !types[k].deprecated);
        return keys.filter((k) => cat === 'all' || (types[k].categories || []).includes(cat));
    }, [types, cat]);

    const verKeys = useMemo(() => {
        if (!versions) return [];
        return Object.keys(versions)
            .filter((v) => (snap ? true : (versions[v].type || 'RELEASE') === 'RELEASE'))
            .filter((v) => !q || v.toLowerCase().includes(q.toLowerCase()))
            .sort(cmpVer);
    }, [versions, snap, q]);

    const isProxy = (types[type]?.categories || []).includes('proxies');

    /* ---- install ---- */
    const run = async () => {
        if (!build || busy) return;
        setConfirm(false); setBusy(true); setResult(null);
        const label = `${types[type]?.name || type} ${ver}${build.buildNumber ? ' · build ' + build.buildNumber : ''}`;

        // work out what to download
        const flat: any[] = ([] as any[]).concat(...((build.installation || []) as any[]).map((s) => (Array.isArray(s) ? s : [s])));
        const dl = flat.filter((s) => s && s.type === 'download' && s.url);
        const plan: Array<{ url: string; file: string }> = dl.length
            ? dl.map((s) => ({ url: s.url as string, file: String(s.file || jar).replace(/^\.?\/*/, '') }))
            : build.jarUrl ? [{ url: build.jarUrl, file: jar }] : [];
        if (!plan.length) {
            setBusy(false);
            setResult({ ok: false, msg: 'This build has no direct download. Pick another build.' });
            return;
        }
        const needStop = true;
        const list: Array<[string, StepState]> = [
            ['Stopping the server', needStop ? 'idle' : 'skip'],
            ['Clearing the old version', 'idle'],
            ['Downloading ' + label, 'idle'],
            ['Applying settings', 'idle'],
            [restart ? 'Starting the server' : 'Finishing up', 'idle'],
        ];
        const set = (i: number, s: StepState) => { list[i][1] = s; if (alive.current) setSteps(list.map((x) => [x[0], x[1]] as [string, StepState])); };
        setSteps(list.map((x) => [x[0], x[1]] as [string, StepState]));
        let at = 0;
        try {
            at = 0; set(0, 'run');
            const st = await http.get(`/api/client/servers/${uuid}/resources`).then((r) => r.data.attributes.current_state as string);
            if (st !== 'offline') {
                await http.post(`/api/client/servers/${uuid}/power`, { signal: 'stop' });
                for (let i = 0; i < 60; i++) {
                    await sleep(2000);
                    const s = await http.get(`/api/client/servers/${uuid}/resources`).then((r) => r.data.attributes.current_state as string);
                    if (s === 'offline') break;
                    if (i === 29) await http.post(`/api/client/servers/${uuid}/power`, { signal: 'kill' });
                    if (i === 59) throw new Error('The server did not stop in time.');
                }
            }
            set(0, 'done');

            at = 1; set(1, 'run');
            const toDelete = Array.from(new Set(plan.map((p) => p.file.split('/').pop() as string).concat(wipe ? ['libraries', 'versions', 'cache', 'plugins/.paper-remapped'] : [])));
            await http.post(`/api/client/servers/${uuid}/files/delete`, { root: '/', files: toDelete }).catch(() => undefined);
            set(1, 'done');

            at = 2; set(2, 'run');
            for (const p of plan) {
                const slash = p.file.lastIndexOf('/');
                await http.post(`/api/client/servers/${uuid}/files/pull`, {
                    url: p.url, directory: slash > 0 ? '/' + p.file.slice(0, slash) : '/', filename: p.file.slice(slash + 1), use_header: false, foreground: true,
                }, { timeout: 600000 });
            }
            for (const s of flat.filter((x) => x && x.type === 'unzip' && x.file)) {
                await http.post(`/api/client/servers/${uuid}/files/decompress`, { root: '/', file: String(s.file).replace(/^\.?\/*/, '') }, { timeout: 600000 });
            }
            set(2, 'done');

            at = 3; set(3, 'run');
            if (!dl.length && jarVar && (jarVar.serverValue || jarVar.defaultValue) !== jar && jarVar.isEditable) {
                await http.put(`/api/client/servers/${uuid}/startup/variable`, { key: 'SERVER_JARFILE', value: jar }).catch(() => undefined);
            }
            if (eula && !isProxy) {
                await http.post(`/api/client/servers/${uuid}/files/write`, 'eula=true\n', { params: { file: '/eula.txt' }, headers: { 'Content-Type': 'text/plain' } }).catch(() => undefined);
            }
            set(3, 'done');

            at = 4; set(4, 'run');
            if (restart) await http.post(`/api/client/servers/${uuid}/power`, { signal: 'start' });
            set(4, 'done');

            const rec = { label, at: Date.now() };
            try { localStorage.setItem(storeKey, JSON.stringify(rec)); } catch (e) { /* ignore */ }
            if (alive.current) { setInstalled(rec); setResult({ ok: true, msg: `${label} is installed${restart ? ' and the server is starting.' : '. Start the server when you are ready.'}` }); }
        } catch (e) {
            set(at, 'fail');
            if (alive.current) setResult({ ok: false, msg: errMsg(e) });
        } finally {
            if (alive.current) setBusy(false);
        }
    };

    const chosen = type ? types[type] : null;

    return (
        <ServerContentBlock title={'Versions'}>
        <div className={'vic-vc'}>
            {/* current */}
            <div className={'vic-vc-card vic-vc-now'}>
                <div className={'vic-vc-ico'}><Svg d={ICO.box} /></div>
                <div>
                    <small>Installed right now</small>
                    <b>{installed ? installed.label : 'Not tracked yet'}</b>
                    <span>{installed?.at ? 'Changed ' + fmtDate(new Date(installed.at).toISOString()) : 'Jar file: ' + jar}</span>
                </div>
                {loadErr && <div className={'vic-vc-warn'}><Svg d={ICO.alert} />Live list unavailable ({loadErr}) — showing common software only.<button type={'button'} onClick={loadTypes}>Retry</button></div>}
            </div>

            {/* 1 software */}
            <div className={'vic-vc-card'}>
                <div className={'vic-vc-h'}><span>1</span><h3>Choose software</h3>
                    <div className={'vic-vc-pills'}>{CATS.map(([k, l]) => <button key={k} type={'button'} className={cat === k ? 'on' : ''} onClick={() => setCat(k)}>{l}</button>)}</div>
                </div>
                <div className={'vic-vc-grid'}>
                    {!Object.keys(types).length && Array.from({ length: 8 }).map((_, i) => <div key={i} className={'vic-vc-sk'} />)}
                    {typeKeys.map((k) => (
                        <button key={k} type={'button'} className={'vic-vc-type' + (type === k ? ' on' : '')} onClick={() => setType(k)} title={types[k].description || ''}>
                            {types[k].icon ? <img src={types[k].icon} alt={''} onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} /> : <i><Svg d={ICO.box} /></i>}
                            <b>{types[k].name}</b>
                            {types[k].experimental && <em>beta</em>}
                        </button>
                    ))}
                </div>
            </div>

            {/* 2 version */}
            {type && (
                <div className={'vic-vc-card'}>
                    <div className={'vic-vc-h'}><span>2</span><h3>Pick a {chosen?.name} version</h3>
                        <label className={'vic-vc-sw'}><input type={'checkbox'} checked={snap} onChange={(e) => setSnap(e.target.checked)} /><i />Snapshots</label>
                        <div className={'vic-vc-find'}><Svg d={ICO.search} /><input placeholder={'Search versions'} value={q} onChange={(e) => setQ(e.target.value)} /></div>
                    </div>
                    {vErr && <div className={'vic-vc-warn'}><Svg d={ICO.alert} />{vErr}</div>}
                    {!versions && !vErr && <div className={'vic-vc-load'}>Loading versions…</div>}
                    {versions && (
                        <div className={'vic-vc-vers'}>
                            {verKeys.map((v) => (
                                <button key={v} type={'button'} className={ver === v ? 'on' : ''} onClick={() => setVer(v)}>{v}{versions[v].java ? <small>Java {versions[v].java}</small> : null}</button>
                            ))}
                            {!verKeys.length && <div className={'vic-vc-load'}>No versions match.</div>}
                        </div>
                    )}
                </div>
            )}

            {/* 3 build + options */}
            {type && ver && (
                <div className={'vic-vc-card'}>
                    <div className={'vic-vc-h'}><span>3</span><h3>Build &amp; options</h3></div>
                    {bErr && <div className={'vic-vc-warn'}><Svg d={ICO.alert} />{bErr}</div>}
                    {!builds && !bErr && <div className={'vic-vc-load'}>Loading builds…</div>}
                    {builds && (
                        <div className={'vic-vc-builds'}>
                            {builds.slice(0, 30).map((b, i) => (
                                <button key={b.id} type={'button'} className={build?.id === b.id ? 'on' : ''} onClick={() => setBuild(b)}>
                                    <b>{b.buildNumber ? 'Build ' + b.buildNumber : b.name || ver}</b>
                                    {i === 0 && <em>latest</em>}
                                    <small>{[fmtSize(b.jarSize), fmtDate(b.created)].filter(Boolean).join(' · ')}</small>
                                </button>
                            ))}
                        </div>
                    )}
                    <div className={'vic-vc-opts'}>
                        <label className={'vic-vc-sw'}><input type={'checkbox'} checked={restart} onChange={(e) => setRestart(e.target.checked)} /><i />Start the server afterwards</label>
                        {!isProxy && <label className={'vic-vc-sw'}><input type={'checkbox'} checked={eula} onChange={(e) => setEula(e.target.checked)} /><i />Accept the Minecraft EULA</label>}
                        <label className={'vic-vc-sw'}><input type={'checkbox'} checked={wipe} onChange={(e) => setWipe(e.target.checked)} /><i />Also clear libraries &amp; cache <small>(fixes most “won’t boot after downgrade” errors)</small></label>
                        <label className={'vic-vc-file'}>Jar file name<input value={jar} onChange={(e) => setJar(e.target.value.replace(/[^\w.\-]/g, ''))} /></label>
                    </div>
                </div>
            )}

            {/* action */}
            {type && ver && build && !steps.length && (
                <div className={'vic-vc-bar'}>
                    <div><small>Ready to install</small><b>{chosen?.name} {ver}{build.buildNumber ? ' · build ' + build.buildNumber : ''}</b></div>
                    <button type={'button'} className={'vic-vc-go'} disabled={busy} onClick={() => setConfirm(true)}><Svg d={ICO.swap} />Install this version</button>
                </div>
            )}

            {/* progress */}
            {steps.length > 0 && (
                <div className={'vic-vc-card vic-vc-run'}>
                    <div className={'vic-vc-h'}><h3>{busy ? 'Installing…' : result?.ok ? 'All done' : 'Stopped'}</h3></div>
                    <ol>
                        {steps.map(([t, s]) => <li key={t} className={s}><i>{s === 'done' ? <Svg d={ICO.check} /> : s === 'fail' ? <Svg d={ICO.alert} /> : null}</i>{t}</li>)}
                    </ol>
                    {result && <div className={'vic-vc-res ' + (result.ok ? 'ok' : 'bad')}>{result.msg}</div>}
                    {!busy && <button type={'button'} className={'vic-vc-ghost'} onClick={() => { setSteps([]); setResult(null); }}>{result?.ok ? 'Change again' : 'Back'}</button>}
                </div>
            )}

            {/* confirm */}
            {confirm && build && ReactDOM.createPortal(
                <div className={'vic-vc-modal'} onClick={() => setConfirm(false)}>
                    <div className={'vic-vc-box'} onClick={(e) => e.stopPropagation()}>
                        <h2>Install {chosen?.name} {ver}?</h2>
                        <p>The server will be stopped and the current jar replaced{wipe ? ', and libraries and cache cleared' : ''}. Your worlds and plugin data stay as they are. Switching to an older version can corrupt worlds made on a newer one, so take a backup first if you are not sure.</p>
                        <div className={'vic-vc-row'}>
                            <button type={'button'} className={'vic-vc-ghost'} onClick={() => setConfirm(false)}>Cancel</button>
                            <button type={'button'} className={'vic-vc-go'} onClick={run}>Install</button>
                        </div>
                    </div>
                </div>
            ,
                document.body
            )}
        </div>
        </ServerContentBlock>
    );
};
