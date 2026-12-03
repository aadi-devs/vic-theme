package cloud.dreamnodes.monitor;

import org.bukkit.plugin.java.JavaPlugin;

import java.io.File;
import java.lang.management.ManagementFactory;
import java.lang.reflect.Method;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.logging.Logger;

/**
 * DreamNodes Monitor — a small, host-side performance agent and in-panel Spark
 * replacement.
 *
 * It samples TPS, tick time (with percentiles), CPU (process + system), heap and
 * GC, threads, per-world entities/chunks, and runs a sampling profiler of the
 * server thread to see which plugins eat the most tick time. It writes the whole
 * picture to {@code plugins/DreamNodesMonitor/metrics.json} (read by the panel's
 * Performance tab) and posts lag / TPS / memory alerts and an hourly report to a
 * Discord webhook.
 *
 * All server-API access is by reflection + JDK management beans, so one jar runs
 * on any 1.13+ server (Spigot / Paper / Purpur / forks) without the API on the
 * classpath.
 */
public class MonitorPlugin extends JavaPlugin {

    private volatile boolean running = false;
    private Thread worker;
    private Logger log;

    // config
    private String webhook = "";
    private String serverName = "Server";
    private double tpsWarn = 17.0;
    private double msptWarn = 50.0;
    private int memWarn = 92;
    private int sampleMs = 100;
    private int heartbeatMin = 60;
    private int cooldownSec = 300;
    private int metricsSec = 5;
    private int windowSec = 60;
    private boolean enabled = true;

    // profiler
    private final Map<String, long[]> pluginSamples = new HashMap<>();
    private long totalSamples = 0;

    // history
    private final Deque<Double> tpsHist = new ArrayDeque<>();
    private final Deque<Double> msptHist = new ArrayDeque<>();
    private final Deque<Double> cpuHist = new ArrayDeque<>();
    private static final int HIST = 90;

    // alerts
    private final Map<String, Long> lastAlert = new HashMap<>();

    private long lastCrash = 0;
    private File dir;
    private Object server;

    // world stats are collected on the main thread (Paper forbids off-thread
    // world access) and cached here for the async writer to read.
    private volatile String worldsCache = "[]";

    // JDK management beans
    private Object osBean;
    private Method mProcCpu, mSysCpu;

    @Override
    public void onEnable() {
        log = getLogger();
        try { server = getClass().getMethod("getServer").invoke(this); } catch (Throwable t) { server = null; }
        dir = getDataFolder();
        if (dir != null && !dir.exists()) dir.mkdirs();
        loadConfig();
        loadState();
        detectCrash();
        setupBeans();
        if (!enabled) { log.info("DreamNodes Monitor disabled in config.yml."); return; }
        scheduleWorldCollector();
        running = true;
        worker = new Thread(this::loop, "DreamNodes-Monitor");
        worker.setDaemon(true);
        worker.start();
        log.info("DreamNodes Monitor active for \"" + serverName + "\".");
        send(embed("✅ Monitor online", serverName + " is being watched.", 0x8fe0c0, null));
    }

    @Override
    public void onDisable() {
        running = false;
        if (worker != null) worker.interrupt();
        File flag = new File(dir, "running.flag");
        if (flag.exists()) flag.delete(); // clean shutdown -> no crash next boot
    }

    // ---------------------------------------------------------------- config

    private void loadConfig() {
        try {
            File cfg = new File(dir, "config.yml");
            if (!cfg.exists()) {
                Files.write(cfg.toPath(), ("# DreamNodes Monitor\n"
                        + "enabled: true\n"
                        + "webhook: \"\"\n"
                        + "server-name: \"" + serverName + "\"\n"
                        + "tps-warn: 17.0\n"
                        + "mspt-warn: 50.0\n"
                        + "mem-warn-percent: 92\n"
                        + "sample-ms: 100\n"
                        + "metrics-seconds: 5\n"
                        + "window-seconds: 60\n"
                        + "heartbeat-minutes: 60\n"
                        + "alert-cooldown-seconds: 300\n").getBytes(StandardCharsets.UTF_8));
            }
            for (String raw : Files.readAllLines(cfg.toPath(), StandardCharsets.UTF_8)) {
                String line = raw.trim();
                if (line.isEmpty() || line.startsWith("#")) continue;
                int c = line.indexOf(':');
                if (c < 0) continue;
                String k = line.substring(0, c).trim(), v = line.substring(c + 1).trim();
                if (v.startsWith("\"") && v.endsWith("\"") && v.length() >= 2) v = v.substring(1, v.length() - 1);
                switch (k) {
                    case "enabled": enabled = Boolean.parseBoolean(v); break;
                    case "webhook": webhook = v; break;
                    case "server-name": if (!v.isEmpty()) serverName = v; break;
                    case "tps-warn": tpsWarn = parseD(v, tpsWarn); break;
                    case "mspt-warn": msptWarn = parseD(v, msptWarn); break;
                    case "mem-warn-percent": memWarn = (int) parseD(v, memWarn); break;
                    case "sample-ms": sampleMs = Math.max(20, (int) parseD(v, sampleMs)); break;
                    case "metrics-seconds": metricsSec = Math.max(1, (int) parseD(v, metricsSec)); break;
                    case "window-seconds": windowSec = Math.max(10, (int) parseD(v, windowSec)); break;
                    case "heartbeat-minutes": heartbeatMin = (int) parseD(v, heartbeatMin); break;
                    case "alert-cooldown-seconds": cooldownSec = (int) parseD(v, cooldownSec); break;
                    default: break;
                }
            }
        } catch (Throwable t) { log.warning("config.yml: " + t.getMessage()); }
    }

    private static double parseD(String s, double d) { try { return Double.parseDouble(s); } catch (Exception e) { return d; } }

    private void loadState() {
        try {
            File st = new File(dir, "state.json");
            if (st.exists()) {
                String s = new String(Files.readAllBytes(st.toPath()), StandardCharsets.UTF_8);
                int i = s.indexOf("\"lastCrash\"");
                if (i >= 0) {
                    String num = s.substring(s.indexOf(':', i) + 1).replaceAll("[^0-9].*$", "").trim();
                    if (!num.isEmpty()) lastCrash = Long.parseLong(num);
                }
            }
        } catch (Throwable ignored) {}
    }

    private void saveState() {
        try { Files.write(new File(dir, "state.json").toPath(), ("{\"lastCrash\":" + lastCrash + "}").getBytes(StandardCharsets.UTF_8)); }
        catch (Throwable ignored) {}
    }

    /** running.flag is touched while alive and deleted on clean shutdown. If it
        survived a restart, the previous run crashed. */
    private void detectCrash() {
        try {
            File flag = new File(dir, "running.flag");
            if (flag.exists()) {
                lastCrash = flag.lastModified();
                saveState();
                send(embed("⚠️ Previous session ended unexpectedly",
                        serverName + " did not shut down cleanly last time — likely a crash.", 0xff8a5c, null));
            }
            touchFlag();
        } catch (Throwable ignored) {}
    }

    private void touchFlag() {
        try {
            File flag = new File(dir, "running.flag");
            if (!flag.exists()) Files.write(flag.toPath(), new byte[0]);
            flag.setLastModified(System.currentTimeMillis());
        } catch (Throwable ignored) {}
    }

    private void setupBeans() {
        try {
            osBean = ManagementFactory.getOperatingSystemMXBean();
            for (Method m : osBean.getClass().getMethods()) {
                if (m.getName().equals("getProcessCpuLoad")) { m.setAccessible(true); mProcCpu = m; }
                if (m.getName().equals("getCpuLoad") || m.getName().equals("getSystemCpuLoad")) { m.setAccessible(true); mSysCpu = m; }
            }
        } catch (Throwable ignored) {}
    }

    // ------------------------------------------------------------------ loop

    private void loop() {
        long lastHeartbeat = System.currentTimeMillis();
        long lastRollup = System.currentTimeMillis();
        long lastMetrics = 0;
        long lastWindow = System.currentTimeMillis();
        Thread serverThread = findServerThread();
        while (running) {
            try {
                if (serverThread == null || !serverThread.isAlive()) serverThread = findServerThread();
                if (serverThread != null) sampleStack(serverThread);
                long now = System.currentTimeMillis();

                if (now - lastRollup >= 1000) { lastRollup = now; checkMetrics(); touchFlag(); }
                if (now - lastMetrics >= metricsSec * 1000L) { lastMetrics = now; writeMetrics(); }
                if (now - lastWindow >= windowSec * 1000L) {
                    lastWindow = now;
                    synchronized (pluginSamples) { pluginSamples.clear(); totalSamples = 0; }
                }
                if (heartbeatMin > 0 && now - lastHeartbeat >= heartbeatMin * 60_000L) {
                    lastHeartbeat = now; send(heartbeatEmbed());
                }
                Thread.sleep(sampleMs);
            } catch (InterruptedException ie) {
                return;
            } catch (Throwable t) {
                try { Thread.sleep(1000); } catch (InterruptedException ie) { return; }
            }
        }
    }

    // ------------------------------------------------------------- metrics IO

    private void writeMetrics() {
        try {
            double[] tps = tpsArr();
            double mspt = mspt();
            push(tpsHist, tps.length > 0 ? tps[0] : -1);
            push(msptHist, mspt);
            double cpuP = cpu(mProcCpu), cpuS = cpu(mSysCpu);
            push(cpuHist, cpuP >= 0 ? cpuP * 100 : -1);

            Runtime rt = Runtime.getRuntime();
            long heapUsed = rt.totalMemory() - rt.freeMemory();
            long heapMax = rt.maxMemory();

            long gcCount = 0, gcTime = 0;
            try {
                for (java.lang.management.GarbageCollectorMXBean g : ManagementFactory.getGarbageCollectorMXBeans()) {
                    if (g.getCollectionCount() > 0) gcCount += g.getCollectionCount();
                    if (g.getCollectionTime() > 0) gcTime += g.getCollectionTime();
                }
            } catch (Throwable ignored) {}

            java.lang.management.ThreadMXBean th = ManagementFactory.getThreadMXBean();
            long uptime = ManagementFactory.getRuntimeMXBean().getUptime();

            // mspt percentiles from history window
            List<Double> ms = new ArrayList<>();
            synchronized (msptHist) { for (double d : msptHist) if (d >= 0) ms.add(d); }
            ms.sort(null);
            double mMin = ms.isEmpty() ? -1 : ms.get(0);
            double mMax = ms.isEmpty() ? -1 : ms.get(ms.size() - 1);
            double mMed = pct(ms, 50), m95 = pct(ms, 95);

            StringBuilder j = new StringBuilder();
            j.append('{');
            j.append("\"ts\":").append(System.currentTimeMillis());
            j.append(",\"server\":").append(js(serverName));
            j.append(",\"version\":\"1.1.0\"");
            j.append(",\"uptimeMs\":").append(uptime);
            j.append(",\"lastCrash\":").append(lastCrash);
            j.append(",\"tps1\":").append(n(tps.length > 0 ? tps[0] : -1));
            j.append(",\"tps5\":").append(n(tps.length > 1 ? tps[1] : -1));
            j.append(",\"tps15\":").append(n(tps.length > 2 ? tps[2] : -1));
            j.append(",\"msptAvg\":").append(n(mspt));
            j.append(",\"msptMin\":").append(n(mMin));
            j.append(",\"msptMedian\":").append(n(mMed));
            j.append(",\"mspt95\":").append(n(m95));
            j.append(",\"msptMax\":").append(n(mMax));
            j.append(",\"cpuProcess\":").append(n(cpuP >= 0 ? cpuP * 100 : -1));
            j.append(",\"cpuSystem\":").append(n(cpuS >= 0 ? cpuS * 100 : -1));
            j.append(",\"loadAvg\":").append(n(loadAvg()));
            j.append(",\"cores\":").append(rt.availableProcessors());
            j.append(",\"heapUsed\":").append(heapUsed);
            j.append(",\"heapMax\":").append(heapMax);
            j.append(",\"gcCount\":").append(gcCount);
            j.append(",\"gcTimeMs\":").append(gcTime);
            j.append(",\"threads\":").append(th.getThreadCount());
            j.append(",\"threadsPeak\":").append(th.getPeakThreadCount());
            j.append(",\"players\":").append(players());
            j.append(",\"maxPlayers\":").append(maxPlayers());
            j.append(",\"windowSec\":").append(windowSec);
            j.append(",\"tpsHistory\":").append(arr(tpsHist));
            j.append(",\"msptHistory\":").append(arr(msptHist));
            j.append(",\"cpuHistory\":").append(arr(cpuHist));
            j.append(",\"worlds\":").append(worldsCache);
            j.append(",\"plugins\":").append(pluginsJson());
            j.append('}');

            File tmp = new File(dir, "metrics.json.tmp");
            Files.write(tmp.toPath(), j.toString().getBytes(StandardCharsets.UTF_8));
            Files.move(tmp.toPath(), new File(dir, "metrics.json").toPath(), StandardCopyOption.REPLACE_EXISTING);
        } catch (Throwable t) {
            log.fine("writeMetrics: " + t.getMessage());
        }
    }

    private static void push(Deque<Double> d, double v) {
        synchronized (d) { d.addLast(v); while (d.size() > HIST) d.removeFirst(); }
    }

    private static String arr(Deque<Double> d) {
        StringBuilder b = new StringBuilder("[");
        synchronized (d) {
            boolean first = true;
            for (double v : d) { if (!first) b.append(','); b.append(n(v)); first = false; }
        }
        return b.append(']').toString();
    }

    private static double pct(List<Double> sorted, int p) {
        if (sorted.isEmpty()) return -1;
        int i = (int) Math.ceil(p / 100.0 * sorted.size()) - 1;
        return sorted.get(Math.max(0, Math.min(sorted.size() - 1, i)));
    }

    private static String n(double d) {
        if (d < 0 || Double.isNaN(d) || Double.isInfinite(d)) return "null";
        return String.format("%.2f", d);
    }

    // --------------------------------------------------------------- readings

    private double[] tpsArr() {
        try {
            Object a = call(server, "getTPS");
            if (a instanceof double[]) return (double[]) a;
        } catch (Throwable ignored) {}
        return new double[0];
    }

    private double tps() { double[] a = tpsArr(); return a.length > 0 ? Math.min(a[0], 20) : -1; }

    private double mspt() {
        try { Object v = call(server, "getAverageTickTime"); if (v instanceof Double) return (Double) v; } catch (Throwable ignored) {}
        return -1;
    }

    private int players() {
        try { Object c = call(server, "getOnlinePlayers"); if (c instanceof Collection) return ((Collection<?>) c).size(); } catch (Throwable ignored) {}
        return -1;
    }

    private int maxPlayers() {
        try { Object v = call(server, "getMaxPlayers"); if (v instanceof Integer) return (Integer) v; } catch (Throwable ignored) {}
        return -1;
    }

    private double cpu(Method m) {
        try { if (m != null && osBean != null) { Object v = m.invoke(osBean); if (v instanceof Double) return (Double) v; } } catch (Throwable ignored) {}
        return -1;
    }

    private double loadAvg() {
        try { return ((java.lang.management.OperatingSystemMXBean) osBean).getSystemLoadAverage(); } catch (Throwable ignored) { return -1; }
    }

    /** Register a repeating main-thread task that refreshes {@link #worldsCache}.
        World access must happen on the server thread, so we cannot do it in the
        async writer. */
    private void scheduleWorldCollector() {
        try {
            Object sched = call(server, "getScheduler");
            if (sched == null) return;
            Runnable collector = () -> { try { worldsCache = buildWorlds(); } catch (Throwable ignored) {} };
            for (Method mm : sched.getClass().getMethods()) {
                if (mm.getName().equals("runTaskTimer") && mm.getParameterCount() == 4
                        && mm.getParameterTypes()[1].isInstance(collector)) {
                    mm.invoke(sched, this, collector, 40L, 100L); // every 100 ticks (~5s)
                    return;
                }
            }
            log.fine("No runTaskTimer(Plugin,Runnable,long,long) found — world stats disabled.");
        } catch (Throwable t) {
            log.fine("world collector: " + t.getMessage());
        }
    }

    private String buildWorlds() {
        StringBuilder b = new StringBuilder("[");
        try {
            Object ws = call(server, "getWorlds");
            if (ws instanceof List) {
                boolean first = true;
                for (Object w : (List<?>) ws) {
                    String name = (String) call(w, "getName");
                    int ent = sizeOf(call(w, "getEntities"));
                    int players = sizeOf(call(w, "getPlayers"));
                    int chunks = 0;
                    Object lc = call(w, "getLoadedChunks");
                    if (lc instanceof Object[]) chunks = ((Object[]) lc).length;
                    if (!first) b.append(',');
                    b.append("{\"name\":").append(js(name == null ? "?" : name))
                            .append(",\"entities\":").append(ent)
                            .append(",\"players\":").append(players)
                            .append(",\"chunks\":").append(chunks).append('}');
                    first = false;
                }
            }
        } catch (Throwable ignored) {}
        return b.append(']').toString();
    }

    private static int sizeOf(Object o) { return o instanceof Collection ? ((Collection<?>) o).size() : (o instanceof Object[] ? ((Object[]) o).length : 0); }

    // ------------------------------------------------------------- profiler

    private Thread findServerThread() {
        for (Thread t : Thread.getAllStackTraces().keySet()) {
            String n = t.getName();
            if (n != null && (n.equals("Server thread") || n.startsWith("Server thread"))) return t;
        }
        return null;
    }

    private void sampleStack(Thread t) {
        StackTraceElement[] st = t.getStackTrace();
        if (st.length == 0) return;
        Map<String, String> pkgs = pluginPackages();
        String hit = null;
        for (StackTraceElement e : st) {
            String cls = e.getClassName();
            for (Map.Entry<String, String> p : pkgs.entrySet()) if (cls.startsWith(p.getKey())) { hit = p.getValue(); break; }
            if (hit != null) break;
        }
        synchronized (pluginSamples) {
            totalSamples++;
            if (hit != null) pluginSamples.computeIfAbsent(hit, k -> new long[1])[0]++;
        }
    }

    private Map<String, String> cachedPkgs;
    private long cachedPkgsAt = 0;

    private Map<String, String> pluginPackages() {
        long now = System.currentTimeMillis();
        if (cachedPkgs != null && now - cachedPkgsAt < 30_000) return cachedPkgs;
        Map<String, String> m = new HashMap<>();
        try {
            Object pm = call(server, "getPluginManager");
            Object plugins = call(pm, "getPlugins");
            if (plugins instanceof Object[]) {
                for (Object p : (Object[]) plugins) {
                    String name = (String) call(p, "getName");
                    Object desc = call(p, "getDescription");
                    String main = (String) call(desc, "getMain");
                    if (main == null || name == null || "DreamNodesMonitor".equals(name)) continue;
                    int dot = main.lastIndexOf('.');
                    m.put(dot > 0 ? main.substring(0, dot) : main, name);
                }
            }
        } catch (Throwable ignored) {}
        cachedPkgs = m; cachedPkgsAt = now; return m;
    }

    private List<Map.Entry<String, Long>> topPlugins() {
        List<Map.Entry<String, Long>> list = new ArrayList<>();
        long tot;
        synchronized (pluginSamples) {
            tot = totalSamples;
            for (Map.Entry<String, long[]> e : pluginSamples.entrySet())
                list.add(new java.util.AbstractMap.SimpleEntry<>(e.getKey(), e.getValue()[0]));
        }
        list.sort((a, b) -> Long.compare(b.getValue(), a.getValue()));
        totalForPct = tot;
        return list;
    }

    private long totalForPct = 0;

    private String pluginsJson() {
        List<Map.Entry<String, Long>> list = topPlugins();
        StringBuilder b = new StringBuilder("[");
        boolean first = true;
        for (Map.Entry<String, Long> e : list) {
            double p = totalForPct > 0 ? e.getValue() * 100.0 / totalForPct : 0;
            if (p < 0.5) continue;
            if (!first) b.append(',');
            b.append("{\"name\":").append(js(e.getKey())).append(",\"pct\":").append(n(p)).append('}');
            first = false;
        }
        return b.append(']').toString();
    }

    private String topPluginsText() {
        List<Map.Entry<String, Long>> list = topPlugins();
        StringBuilder sb = new StringBuilder();
        int n = 0;
        for (Map.Entry<String, Long> e : list) {
            double p = totalForPct > 0 ? e.getValue() * 100.0 / totalForPct : 0;
            if (p < 1) continue;
            sb.append("• **").append(e.getKey()).append("** — ").append(String.format("%.1f", p)).append("%\n");
            if (++n >= 6) break;
        }
        return sb.length() == 0 ? null : sb.toString();
    }

    // ------------------------------------------------------------- alerts

    private void checkMetrics() {
        double tps = tps(), mspt = mspt();
        long max = Runtime.getRuntime().maxMemory();
        long used = Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory();
        int memPct = max > 0 ? (int) (used * 100 / max) : 0;
        if (tps > 0 && tps < tpsWarn) alert("tps", "⚠️ Low TPS on " + serverName, "TPS has dropped to **" + f1(tps) + "** (warn below " + f1(tpsWarn) + ").", 0xffb020, true);
        if (mspt > 0 && mspt > msptWarn) alert("mspt", "⚠️ Slow ticks on " + serverName, "Average tick time is **" + f1(mspt) + " ms** (warn above " + f1(msptWarn) + " ms).", 0xffb020, true);
        if (memPct >= memWarn) alert("mem", "🔥 Memory high on " + serverName, "Heap is at **" + memPct + "%** (" + mib(used) + " / " + mib(max) + ").", 0xef5a4a, false);
    }

    private void alert(String kind, String title, String desc, int color, boolean withPlugins) {
        long now = System.currentTimeMillis();
        synchronized (lastAlert) {
            Long last = lastAlert.get(kind);
            if (last != null && now - last < cooldownSec * 1000L) return;
            lastAlert.put(kind, now);
        }
        send(embed(title, desc, color, withPlugins ? topPluginsText() : null));
    }

    private Map<String, Object> heartbeatEmbed() {
        double tps = tps(), mspt = mspt();
        long max = Runtime.getRuntime().maxMemory();
        long used = Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory();
        int memPct = max > 0 ? (int) (used * 100 / max) : 0;
        String d = "TPS **" + (tps > 0 ? f1(tps) : "n/a") + "** · MSPT **" + (mspt > 0 ? f1(mspt) + " ms" : "n/a")
                + "** · RAM **" + memPct + "%** (" + mib(used) + "/" + mib(max) + ") · Players **" + Math.max(players(), 0) + "**";
        return embed("📊 " + serverName + " — hourly report", d, 0x8bb7ff, topPluginsText());
    }

    private Map<String, Object> embed(String title, String desc, int color, String fieldPlugins) {
        Map<String, Object> e = new LinkedHashMap<>();
        e.put("title", title); e.put("description", desc); e.put("color", color);
        if (fieldPlugins != null) e.put("_plugins", fieldPlugins);
        return e;
    }

    private void send(Map<String, Object> embed) {
        if (webhook == null || !webhook.startsWith("http")) return;
        new Thread(() -> post(embed), "DreamNodes-Monitor-Webhook").start();
    }

    private void post(Map<String, Object> embed) {
        try {
            StringBuilder j = new StringBuilder();
            j.append("{\"username\":\"DreamNodes Monitor\",\"embeds\":[{");
            j.append("\"title\":").append(js((String) embed.get("title"))).append(',');
            j.append("\"description\":").append(js((String) embed.get("description"))).append(',');
            j.append("\"color\":").append(embed.get("color"));
            Object pf = embed.get("_plugins");
            if (pf instanceof String) j.append(",\"fields\":[{\"name\":\"Top plugins by tick time\",\"value\":").append(js((String) pf)).append("}]");
            j.append(",\"footer\":{\"text\":").append(js("DreamNodes • " + serverName)).append("}}]}");
            byte[] body = j.toString().getBytes(StandardCharsets.UTF_8);
            HttpURLConnection con = (HttpURLConnection) new URL(webhook).openConnection();
            con.setRequestMethod("POST"); con.setConnectTimeout(8000); con.setReadTimeout(8000);
            con.setDoOutput(true); con.setRequestProperty("Content-Type", "application/json");
            con.getOutputStream().write(body);
            int code = con.getResponseCode();
            con.getInputStream().close();
            if (code >= 300 && code != 429) log.warning("Webhook HTTP " + code);
        } catch (Throwable ignored) {}
    }

    private static String js(String s) {
        if (s == null) return "\"\"";
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\n': b.append("\\n"); break;
                case '\r': break;
                case '\t': b.append("\\t"); break;
                default: if (c < 0x20) b.append(String.format("\\u%04x", (int) c)); else b.append(c);
            }
        }
        return b.append('"').toString();
    }

    // ------------------------------------------------------------- helpers

    private Object call(Object target, String method) throws Exception {
        if (target == null) return null;
        Method m = findMethod(target.getClass(), method);
        if (m == null) return null;
        m.setAccessible(true);
        return m.invoke(target);
    }

    private static Method findMethod(Class<?> c, String name) {
        for (Class<?> k = c; k != null; k = k.getSuperclass())
            for (Method m : k.getMethods()) if (m.getName().equals(name) && m.getParameterCount() == 0) return m;
        for (Class<?> k = c; k != null; k = k.getSuperclass())
            for (Method m : k.getDeclaredMethods()) if (m.getName().equals(name) && m.getParameterCount() == 0) return m;
        return null;
    }

    private static String f1(double d) { return String.format("%.1f", d); }
    private static String mib(long b) { return (b / 1048576) + " MiB"; }
}
