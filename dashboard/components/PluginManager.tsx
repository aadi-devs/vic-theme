import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import http from '@/api/http';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';

/*
 * Vic Theme – in-panel Plugin & Mod manager.
 * Browse, install and update plugins (Paper/Spigot/Purpur/...) and mods
 * (Fabric/Forge/NeoForge/Quilt) from Modrinth, in one click. Modrinth is read
 * straight from the browser (public, CORS-enabled); downloads and the installed
 * list go through the panel's own file API. Installs are tracked in a small
 * manifest so updates are one click.
 */

const MR = 'https://api.modrinth.com/v2';
const UA = 'DreamNodes-Panel/1.0';

const PLUGIN_LOADERS = ['paper', 'purpur', 'spigot', 'bukkit', 'folia', 'velocity', 'bungeecord', 'waterfall'];
const MOD_LOADERS = ['fabric', 'forge', 'neoforge', 'quilt'];
const LABEL: Record<string, string> = {
    paper: 'Paper', purpur: 'Purpur', spigot: 'Spigot', bukkit: 'Bukkit', folia: 'Folia',
    velocity: 'Velocity', bungeecord: 'BungeeCord', waterfall: 'Waterfall',
    fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt',
};
const folderFor = (loader: string) => (MOD_LOADERS.includes(loader) ? '/mods' : '/plugins');
const noun = (loader: string) => (MOD_LOADERS.includes(loader) ? 'mod' : 'plugin');

const fmtNum = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : '' + n);
const fmtBytes = (b: number) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MiB' : Math.round(b / 1024) + ' KiB');
const fmtDate = (s?: string) => { if (!s) return ''; const t = new Date(s); return isNaN(t.getTime()) ? '' : t.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); };

type Hit = { project_id: string; slug: string; title: string; description: string; author: string; downloads: number; icon_url?: string; versions: string[]; latest_version?: string; project_type: string };
type Version = { id: string; name: string; version_number: string; game_versions: string[]; loaders: string[]; version_type: string; date_published: string; downloads: number; files: Array<{ url: string; filename: string; primary: boolean; size: number }> };
type Installed = { name: string; size: number; modified?: string };
type ManifestEntry = { project: string; versionId: string; versionNumber: string; title: string; filename: string };

const mrFetch = async (path: string) => {
    const r = await fetch(MR + path, { headers: { Accept: 'application/json', 'User-Agent': UA } });
    if (!r.ok) throw new Error('Modrinth answered ' + r.status + '.');
    return r.json();
};
const primaryFile = (v: Version) => (v.files.find((f) => f.primary) || v.files[0]);
const errMsg = (e: any) => e?.response?.data?.errors?.[0]?.detail || e?.message || 'Something went wrong.';

const Svg = ({ d }: { d: string }) => (<svg viewBox={'0 0 24 24'} fill={'none'} stroke={'currentColor'} strokeWidth={2} strokeLinecap={'round'} strokeLinejoin={'round'} dangerouslySetInnerHTML={{ __html: d }} />);
const ICO = {
    puzzle: '<path d="M10 3h4v3a2 2 0 104 0h3v4h-3a2 2 0 100 4h3v4h-4a2 2 0 10-4 0H6v-4H3a2 2 0 100-4h3V3z"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>',
    down: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    up: '<path d="M12 21V9M7 14l5-5 5 5"/><path d="M4 5h16"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
};

export default () => {
    const uuid = ServerContext.useStoreState((s) => s.server.data!.uuid);

    const [loader, setLoader] = useState('paper');
    const [mc, setMc] = useState('');
    const [versionsList, setVersionsList] = useState<string[]>([]);
    const [q, setQ] = useState('');
    const [hits, setHits] = useState<Hit[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const [tab, setTab] = useState<'browse' | 'installed'>('browse');

    const [installed, setInstalled] = useState<Installed[] | null>(null);
    const [manifest, setManifest] = useState<Record<string, ManifestEntry>>({});
    const [updates, setUpdates] = useState<Record<string, Version>>({}); // filename -> newer version

    const [picker, setPicker] = useState<{ hit: Hit; versions: Version[] } | null>(null);
    const [working, setWorking] = useState<string>(''); // id being installed
    const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
    const alive = useRef(true);
    useEffect(() => () => { alive.current = false; }, []);

    const folder = folderFor(loader);
    const manifestPath = folder + '/.dreamnodes-plugins.json';
    const flash = (ok: boolean, msg: string) => { setToast({ ok, msg }); setTimeout(() => alive.current && setToast(null), 3500); };

    // game versions for the dropdown + detect current MC version
    useEffect(() => {
        mrFetch('/tag/game_version').then((list: any[]) => {
            if (!alive.current) return;
            const rel = list.filter((v) => v.version_type === 'release').map((v) => v.version);
            setVersionsList(rel);
            setMc((cur) => cur || rel[0] || '');
        }).catch(() => undefined);
        http.get(`/api/client/servers/${uuid}/files/contents`, { params: { file: '/version_history.json' }, transformResponse: (r) => r, responseType: 'text' })
            .then(({ data }) => { const m = /MC:\s*([\d.]+)/.exec(data); if (m && alive.current) setMc(m[1]); })
            .catch(() => undefined);
    }, [uuid]);

    const readManifest = useCallback(async (): Promise<Record<string, ManifestEntry>> => {
        try {
            const { data } = await http.get(`/api/client/servers/${uuid}/files/contents`, { params: { file: manifestPath }, transformResponse: (r) => r, responseType: 'text' });
            return JSON.parse(data) || {};
        } catch (e) { return {}; }
    }, [uuid, manifestPath]);

    const writeManifest = async (man: Record<string, ManifestEntry>) => {
        await http.post(`/api/client/servers/${uuid}/files/write`, JSON.stringify(man, null, 2), { params: { file: manifestPath }, headers: { 'Content-Type': 'text/plain' } }).catch(() => undefined);
    };

    const loadInstalled = useCallback(async () => {
        setInstalled(null);
        try {
            const { data } = await http.get(`/api/client/servers/${uuid}/files/list`, { params: { directory: folder } });
            const files: Installed[] = (data.data || [])
                .filter((f: any) => f.attributes.is_file && /\.jar$/i.test(f.attributes.name))
                .map((f: any) => ({ name: f.attributes.name, size: f.attributes.size, modified: f.attributes.modified_at }));
            const man = await readManifest();
            if (!alive.current) return;
            setManifest(man);
            setInstalled(files);
            checkUpdates(files, man);
        } catch (e) {
            if (alive.current) { setInstalled([]); }
        }
    }, [uuid, folder, readManifest]);

    useEffect(() => { if (tab === 'installed') loadInstalled(); }, [tab, loader]);

    const checkUpdates = async (files: Installed[], man: Record<string, ManifestEntry>) => {
        const found: Record<string, Version> = {};
        for (const f of files) {
            const entry = man[f.name];
            if (!entry) continue;
            try {
                const vs: Version[] = await mrFetch(`/project/${entry.project}/version?loaders=${encodeURIComponent(JSON.stringify([loader]))}&game_versions=${encodeURIComponent(JSON.stringify([mc]))}`);
                const latest = vs[0];
                if (latest && latest.id !== entry.versionId) found[f.name] = latest;
            } catch (e) { /* ignore */ }
        }
        if (alive.current) setUpdates(found);
    };

    const search = useCallback(async () => {
        setErr(''); setBusy(true); setHits(null);
        try {
            const facets: string[][] = [['categories:' + loader]];
            if (mc) facets.push(['versions:' + mc]);
            const url = `/search?limit=30&index=relevance&query=${encodeURIComponent(q)}&facets=${encodeURIComponent(JSON.stringify(facets))}`;
            const data = await mrFetch(url);
            if (alive.current) setHits(data.hits || []);
        } catch (e) { if (alive.current) setErr(errMsg(e)); }
        finally { if (alive.current) setBusy(false); }
    }, [q, loader, mc]);

    useEffect(() => { search(); /* eslint-disable-next-line */ }, [loader]);

    const openVersions = async (hit: Hit) => {
        setWorking(hit.project_id);
        try {
            const vs: Version[] = await mrFetch(`/project/${hit.project_id}/version?loaders=${encodeURIComponent(JSON.stringify([loader]))}${mc ? '&game_versions=' + encodeURIComponent(JSON.stringify([mc])) : ''}`);
            if (alive.current) setPicker({ hit, versions: vs });
        } catch (e) { flash(false, errMsg(e)); }
        finally { if (alive.current) setWorking(''); }
    };

    const install = async (hit: Hit, v: Version, replaceFile?: string) => {
        const file = primaryFile(v);
        if (!file) { flash(false, 'That version has no downloadable file.'); return; }
        setWorking(hit.project_id); setPicker(null);
        try {
            await http.post(`/api/client/servers/${uuid}/files/pull`, { url: file.url, directory: folder, filename: file.filename, foreground: true }, { timeout: 300000 });
            if (replaceFile && replaceFile !== file.filename) {
                await http.post(`/api/client/servers/${uuid}/files/delete`, { root: folder, files: [replaceFile] }).catch(() => undefined);
            }
            const man = await readManifest();
            if (replaceFile && replaceFile !== file.filename) delete man[replaceFile];
            man[file.filename] = { project: hit.project_id, versionId: v.id, versionNumber: v.version_number, title: hit.title, filename: file.filename };
            await writeManifest(man);
            flash(true, `${hit.title} ${v.version_number} installed. Restart the server to load it.`);
            if (tab === 'installed') loadInstalled();
        } catch (e) { flash(false, errMsg(e)); }
        finally { if (alive.current) setWorking(''); }
    };

    const installLatest = async (hit: Hit) => {
        setWorking(hit.project_id);
        try {
            const vs: Version[] = await mrFetch(`/project/${hit.project_id}/version?loaders=${encodeURIComponent(JSON.stringify([loader]))}${mc ? '&game_versions=' + encodeURIComponent(JSON.stringify([mc])) : ''}`);
            if (!vs.length) { flash(false, 'No build of this for ' + LABEL[loader] + (mc ? ' ' + mc : '') + '.'); setWorking(''); return; }
            await install(hit, vs[0]);
        } catch (e) { flash(false, errMsg(e)); setWorking(''); }
    };

    const update = async (file: Installed) => {
        const v = updates[file.name]; const entry = manifest[file.name];
        if (!v || !entry) return;
        await install({ project_id: entry.project, title: entry.title } as Hit, v, file.name);
        setUpdates((u) => { const n = { ...u }; delete n[file.name]; return n; });
    };

    const remove = async (file: Installed) => {
        setWorking(file.name);
        try {
            await http.post(`/api/client/servers/${uuid}/files/delete`, { root: folder, files: [file.name] });
            const man = await readManifest(); delete man[file.name]; await writeManifest(man);
            flash(true, file.name + ' removed.');
            loadInstalled();
        } catch (e) { flash(false, errMsg(e)); }
        finally { if (alive.current) setWorking(''); }
    };

    const loaderGroups = useMemo(() => ({ Plugins: PLUGIN_LOADERS, Mods: MOD_LOADERS }), []);

    return (
        <ServerContentBlock title={'Plugins'}>
            <div className={'vic-vc vic-pl'}>
                <div className={'vic-vc-card'}>
                    <div className={'vic-pl-controls'}>
                        <label>Type
                            <select value={loader} onChange={(e) => { setLoader(e.target.value); setHits(null); }}>
                                {Object.entries(loaderGroups).map(([g, ls]) => (
                                    <optgroup key={g} label={g}>{ls.map((l) => <option key={l} value={l}>{LABEL[l]}</option>)}</optgroup>
                                ))}
                            </select>
                        </label>
                        <label>Minecraft
                            <select value={mc} onChange={(e) => setMc(e.target.value)}>
                                <option value={''}>Any</option>
                                {versionsList.slice(0, 60).map((v) => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </label>
                        <div className={'vic-pl-search'}>
                            <Svg d={ICO.search} />
                            <input placeholder={`Search ${noun(loader)}s`} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} />
                            <button type={'button'} className={'vic-vc-go vic-pm-sm'} onClick={search}>Search</button>
                        </div>
                    </div>
                    <div className={'vic-pl-tabs'}>
                        <button type={'button'} className={tab === 'browse' ? 'on' : ''} onClick={() => setTab('browse')}>Browse</button>
                        <button type={'button'} className={tab === 'installed' ? 'on' : ''} onClick={() => setTab('installed')}>Installed</button>
                        <span>Installs into <code>{folder}</code></span>
                    </div>
                </div>

                {err && <div className={'vic-vc-card'}><div className={'vic-vc-warn'}>{err}</div></div>}

                {tab === 'browse' && (
                    <>
                        {busy && !hits && <div className={'vic-vc-card vic-vc-load'}>Searching Modrinth…</div>}
                        {hits && hits.length === 0 && <div className={'vic-vc-card vic-vc-load'}>No {noun(loader)}s found. Try a different search or set Minecraft to “Any”.</div>}
                        <div className={'vic-pl-grid'}>
                            {hits && hits.map((h) => (
                                <div key={h.project_id} className={'vic-vc-card vic-pl-item'}>
                                    <div className={'vic-pl-top'}>
                                        {h.icon_url ? <img src={h.icon_url} alt={''} onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} /> : <i><Svg d={ICO.puzzle} /></i>}
                                        <div className={'vic-pl-meta'}>
                                            <b>{h.title}</b>
                                            <small>by {h.author} · {fmtNum(h.downloads)} downloads</small>
                                        </div>
                                    </div>
                                    <p>{h.description}</p>
                                    <div className={'vic-pl-actions'}>
                                        <button type={'button'} className={'vic-vc-go vic-pm-sm'} disabled={working === h.project_id} onClick={() => installLatest(h)}>
                                            <Svg d={ICO.down} />{working === h.project_id ? 'Installing…' : 'Install latest'}
                                        </button>
                                        <button type={'button'} className={'vic-vc-ghost vic-pm-sm'} disabled={working === h.project_id} onClick={() => openVersions(h)}>Versions</button>
                                        <a className={'vic-pl-link'} href={`https://modrinth.com/project/${h.slug || h.project_id}`} target={'_blank'} rel={'noreferrer'}>page ↗</a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {tab === 'installed' && (
                    <div className={'vic-vc-card'}>
                        <div className={'vic-vc-h'}><h3>Installed in {folder}</h3>
                            <button type={'button'} className={'vic-vc-ghost vic-pm-sm'} onClick={loadInstalled}>Refresh</button>
                        </div>
                        {!installed && <div className={'vic-vc-load'}>Reading {folder}…</div>}
                        {installed && installed.length === 0 && <div className={'vic-vc-load'}>No .jar files here yet.</div>}
                        <div className={'vic-pl-list'}>
                            {installed && installed.map((f) => {
                                const entry = manifest[f.name];
                                const upd = updates[f.name];
                                return (
                                    <div key={f.name} className={'vic-pl-row'}>
                                        <i><Svg d={ICO.puzzle} /></i>
                                        <div className={'vic-pl-rmeta'}>
                                            <b>{entry ? entry.title : f.name}</b>
                                            <small>{entry ? entry.versionNumber + ' · ' : ''}{f.name} · {fmtBytes(f.size)}{!entry ? ' · installed outside the manager' : ''}</small>
                                        </div>
                                        {upd && <button type={'button'} className={'vic-vc-go vic-pm-sm'} disabled={working === entry?.project} onClick={() => update(f)}><Svg d={ICO.up} />Update → {upd.version_number}</button>}
                                        {entry && !upd && <span className={'vic-pl-utd'}><Svg d={ICO.check} />Up to date</span>}
                                        <button type={'button'} className={'vic-vc-ghost vic-pm-sm'} disabled={working === f.name} onClick={() => remove(f)}><Svg d={ICO.trash} /></button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {toast && <div className={'vic-pm-toast ' + (toast.ok ? 'ok' : 'bad')}>{toast.msg}</div>}

                {picker && (
                    <div className={'vic-vc-modal'} onClick={() => setPicker(null)}>
                        <div className={'vic-vc-box vic-pl-pick'} onClick={(e) => e.stopPropagation()}>
                            <h2>{picker.hit.title} — versions</h2>
                            {picker.versions.length === 0 && <p>No build for {LABEL[loader]}{mc ? ' ' + mc : ''}. Set Minecraft to “Any” to see all.</p>}
                            <div className={'vic-pl-vers'}>
                                {picker.versions.slice(0, 40).map((v) => (
                                    <button key={v.id} type={'button'} className={'vic-pl-ver'} onClick={() => install(picker.hit, v)}>
                                        <div><b>{v.version_number}</b> <em className={'vt-' + v.version_type}>{v.version_type}</em></div>
                                        <small>MC {v.game_versions.slice(0, 4).join(', ')}{v.game_versions.length > 4 ? '…' : ''} · {fmtDate(v.date_published)} · {fmtNum(v.downloads)} dl</small>
                                    </button>
                                ))}
                            </div>
                            <div className={'vic-vc-row'}><button type={'button'} className={'vic-vc-ghost'} onClick={() => setPicker(null)}>Close</button></div>
                        </div>
                    </div>
                )}
            </div>
        </ServerContentBlock>
    );
};
