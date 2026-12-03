package cloud.dreamnodes.monitor;

import org.bukkit.plugin.java.JavaPlugin;

import java.io.File;
import java.lang.reflect.Method;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.logging.Logger;

/**
 * DreamNodes Monitor — a tiny, host-side performance agent.
 *
 * Samples TPS, tick time (MSPT), heap memory and player count, and runs a
 * low-rate sampling profiler of the server thread to see which plugins eat the
 * most tick time (Spark-style, but small). It posts a heartbeat and lag/TPS/
 * memory alerts straight to a Discord webhook.
 *
 * Everything that touches the Bukkit API is done by reflection so the jar
 * builds without the server API on the classpath and runs on Spigot, Paper,
 * Purpur and forks alike.
 */
public class MonitorPlugin extends JavaPlugin {

    private volatile boolean running = false;
    private Thread sampler;
    private Logger log;

    // config
    private String webhook = "";
    private String serverName = "Server";
    private double tpsWarn = 17.0;
    private double msptWarn = 50.0;
    private int memWarn = 92;          // percent of max heap
    private int sampleMs = 100;        // profiler sample interval
    private int heartbeatMin = 60;     // 0 disables heartbeat
    private int cooldownSec = 300;     // min seconds between alerts of one kind
    private boolean enabled = true;

    // profiler counts: plugin name -> samples on the server thread this window
    private final Map<String, long[]> pluginSamples = new HashMap<>();
    private long totalSamples = 0;

    // alert debounce
    private final Map<String, Long> lastAlert = new HashMap<>();

    private Object server; // org.bukkit.Server, via reflection

    @Override
    public void onEnable() {
        log = getLogger();
        try {
            server = getClass().getMethod("getServer").invoke(this);
        } catch (Throwable t) {
            server = null;
        }
        loadConfig();
        if (!enabled) {
            log.info("DreamNodes Monitor is disabled in config.yml.");
            return;
        }
        running = true;
        sampler = new Thread(this::loop, "DreamNodes-Monitor");
        sampler.setDaemon(true);
        sampler.start();
        log.info("DreamNodes Monitor active for \"" + serverName + "\".");
        send(embed("✅ Monitor online", serverName + " is being watched.", 0x8fe0c0, null));
    }

    @Override
    public void onDisable() {
        running = false;
        if (sampler != null) sampler.interrupt();
    }

    // ---------------------------------------------------------------- config

    private void loadConfig() {
        try {
            File dir = getDataFolder();
            if (dir != null && !dir.exists()) dir.mkdirs();
            File cfg = new File(dir, "config.yml");
            if (!cfg.exists()) {
                String def = "# DreamNodes Monitor\n"
                        + "enabled: true\n"
                        + "# Discord webhook that receives alerts (set by your host).\n"
                        + "webhook: \"\"\n"
                        + "server-name: \"" + serverName + "\"\n"
                        + "tps-warn: 17.0\n"
                        + "mspt-warn: 50.0\n"
                        + "mem-warn-percent: 92\n"
                        + "sample-ms: 100\n"
                        + "heartbeat-minutes: 60\n"
                        + "alert-cooldown-seconds: 300\n";
                Files.write(cfg.toPath(), def.getBytes(StandardCharsets.UTF_8));
            }
            for (String raw : Files.readAllLines(cfg.toPath(), StandardCharsets.UTF_8)) {
                String line = raw.trim();
                if (line.isEmpty() || line.startsWith("#")) continue;
                int c = line.indexOf(':');
                if (c < 0) continue;
                String k = line.substring(0, c).trim();
                String v = line.substring(c + 1).trim();
                if (v.startsWith("\"") && v.endsWith("\"") && v.length() >= 2) v = v.substring(1, v.length() - 1);
                switch (k) {
                    case "enabled": enabled = Boolean.parseBoolean(v); break;
                    case "webhook": webhook = v; break;
                    case "server-name": if (!v.isEmpty()) serverName = v; break;
                    case "tps-warn": tpsWarn = parseD(v, tpsWarn); break;
                    case "mspt-warn": msptWarn = parseD(v, msptWarn); break;
                    case "mem-warn-percent": memWarn = (int) parseD(v, memWarn); break;
                    case "sample-ms": sampleMs = Math.max(20, (int) parseD(v, sampleMs)); break;
                    case "heartbeat-minutes": heartbeatMin = (int) parseD(v, heartbeatMin); break;
                    case "alert-cooldown-seconds": cooldownSec = (int) parseD(v, cooldownSec); break;
                    default: break;
                }
            }
        } catch (Throwable t) {
            log.warning("Could not read config.yml: " + t.getMessage());
        }
    }

    private static double parseD(String s, double d) {
        try { return Double.parseDouble(s); } catch (Exception e) { return d; }
    }

    // ------------------------------------------------------------------ loop

    private void loop() {
        long lastHeartbeat = System.currentTimeMillis();
        long lastRollup = System.currentTimeMillis();
        Thread serverThread = findServerThread();
        while (running) {
            try {
                // profiler sample
                if (serverThread == null || !serverThread.isAlive()) serverThread = findServerThread();
                if (serverThread != null) sampleStack(serverThread);

                long now = System.currentTimeMillis();

                // evaluate metrics about once a second
                if (now - lastRollup >= 1000) {
                    lastRollup = now;
                    checkMetrics();
                }

                // heartbeat
                if (heartbeatMin > 0 && now - lastHeartbeat >= heartbeatMin * 60_000L) {
                    lastHeartbeat = now;
                    send(heartbeatEmbed());
                    synchronized (pluginSamples) { pluginSamples.clear(); totalSamples = 0; }
                }

                Thread.sleep(sampleMs);
            } catch (InterruptedException ie) {
                return;
            } catch (Throwable t) {
                // never let the agent die on a transient error
                try { Thread.sleep(1000); } catch (InterruptedException ie) { return; }
            }
        }
    }

    private void checkMetrics() {
        double tps = tps();
        double mspt = mspt();
        long maxHeap = Runtime.getRuntime().maxMemory();
        long used = Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory();
        int memPct = maxHeap > 0 ? (int) (used * 100 / maxHeap) : 0;

        if (tps > 0 && tps < tpsWarn) {
            alert("tps", "⚠️ Low TPS on " + serverName,
                    "TPS has dropped to **" + fmt(tps) + "** (warn below " + fmt(tpsWarn) + ").", 0xffb020, true);
        }
        if (mspt > 0 && mspt > msptWarn) {
            alert("mspt", "⚠️ Slow ticks on " + serverName,
                    "Average tick time is **" + fmt(mspt) + " ms** (warn above " + fmt(msptWarn) + " ms).", 0xffb020, true);
        }
        if (memPct >= memWarn) {
            alert("mem", "🔥 Memory high on " + serverName,
                    "Heap is at **" + memPct + "%** (" + mib(used) + " / " + mib(maxHeap) + ").", 0xef5a4a, false);
        }
    }

    private void alert(String kind, String title, String desc, int color, boolean withPlugins) {
        long now = System.currentTimeMillis();
        synchronized (lastAlert) {
            Long last = lastAlert.get(kind);
            if (last != null && now - last < cooldownSec * 1000L) return;
            lastAlert.put(kind, now);
        }
        String extra = withPlugins ? topPluginsText() : null;
        send(embed(title, desc, color, extra));
    }

    // --------------------------------------------------------------- metrics

    private double tps() {
        try {
            Object arr = call(server, "getTPS");
            if (arr instanceof double[]) {
                double[] d = (double[]) arr;
                if (d.length > 0) return Math.min(d[0], 20.0);
            }
        } catch (Throwable ignored) {}
        return -1;
    }

    private double mspt() {
        try {
            Object v = call(server, "getAverageTickTime");
            if (v instanceof Double) return (Double) v;
        } catch (Throwable ignored) {}
        return -1;
    }

    private int players() {
        try {
            Object c = call(server, "getOnlinePlayers");
            if (c instanceof Collection) return ((Collection<?>) c).size();
        } catch (Throwable ignored) {}
        return -1;
    }

    // ------------------------------------------------------------- profiler

    private Thread findServerThread() {
        for (Thread t : Thread.getAllStackTraces().keySet()) {
            String n = t.getName();
            if (n != null && (n.equals("Server thread") || n.startsWith("Server thread"))) return t;
        }
        return null;
    }

    /** Attribute one stack sample of the server thread to the plugin highest in the stack. */
    private void sampleStack(Thread t) {
        StackTraceElement[] st = t.getStackTrace();
        if (st.length == 0) return;
        Map<String, String> pkgs = pluginPackages();
        String hit = null;
        for (StackTraceElement e : st) {
            String cls = e.getClassName();
            for (Map.Entry<String, String> p : pkgs.entrySet()) {
                if (cls.startsWith(p.getKey())) { hit = p.getValue(); break; }
            }
            if (hit != null) break;
        }
        synchronized (pluginSamples) {
            totalSamples++;
            if (hit != null) pluginSamples.computeIfAbsent(hit, k -> new long[1])[0]++;
        }
    }

    private Map<String, String> cachedPkgs;
    private long cachedPkgsAt = 0;

    /** main-class package prefix -> plugin name, refreshed occasionally. */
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
                    if (main == null || name == null) continue;
                    int dot = main.lastIndexOf('.');
                    String pkg = dot > 0 ? main.substring(0, dot) : main;
                    if (name.equals("DreamNodesMonitor")) continue; // don't profile ourselves
                    m.put(pkg, name);
                }
            }
        } catch (Throwable ignored) {}
        cachedPkgs = m;
        cachedPkgsAt = now;
        return m;
    }

    private String topPluginsText() {
        List<Map.Entry<String, Long>> list = new ArrayList<>();
        long tot;
        synchronized (pluginSamples) {
            tot = totalSamples;
            for (Map.Entry<String, long[]> e : pluginSamples.entrySet())
                list.add(new java.util.AbstractMap.SimpleEntry<>(e.getKey(), e.getValue()[0]));
        }
        if (list.isEmpty() || tot == 0) return null;
        list.sort((a, b) -> Long.compare(b.getValue(), a.getValue()));
        StringBuilder sb = new StringBuilder();
        int n = 0;
        for (Map.Entry<String, Long> e : list) {
            double pct = e.getValue() * 100.0 / tot;
            if (pct < 1) continue;
            sb.append("• **").append(e.getKey()).append("** — ").append(fmt(pct)).append("% of tick time\n");
            if (++n >= 6) break;
        }
        return sb.length() == 0 ? null : sb.toString();
    }

    // ------------------------------------------------------------- discord

    private Map<String, Object> heartbeatEmbed() {
        double tps = tps();
        long max = Runtime.getRuntime().maxMemory();
        long used = Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory();
        int memPct = max > 0 ? (int) (used * 100 / max) : 0;
        StringBuilder d = new StringBuilder();
        d.append("TPS **").append(tps > 0 ? fmt(tps) : "n/a").append("** · ");
        double mspt = mspt();
        d.append("MSPT **").append(mspt > 0 ? fmt(mspt) + " ms" : "n/a").append("** · ");
        d.append("RAM **").append(memPct).append("%** (").append(mib(used)).append("/").append(mib(max)).append(") · ");
        d.append("Players **").append(Math.max(players(), 0)).append("**");
        return embed("📊 " + serverName + " — hourly report", d.toString(), 0x8bb7ff, topPluginsText());
    }

    private Map<String, Object> embed(String title, String desc, int color, String fieldPlugins) {
        Map<String, Object> e = new LinkedHashMap<>();
        e.put("title", title);
        e.put("description", desc);
        e.put("color", color);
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
            if (pf instanceof String) {
                j.append(",\"fields\":[{\"name\":\"Top plugins by tick time\",\"value\":")
                        .append(js((String) pf)).append("}]");
            }
            j.append(",\"footer\":{\"text\":").append(js("DreamNodes • " + serverName)).append('}');
            j.append("}]}");

            byte[] body = j.toString().getBytes(StandardCharsets.UTF_8);
            HttpURLConnection con = (HttpURLConnection) new URL(webhook).openConnection();
            con.setRequestMethod("POST");
            con.setConnectTimeout(8000);
            con.setReadTimeout(8000);
            con.setDoOutput(true);
            con.setRequestProperty("Content-Type", "application/json");
            con.getOutputStream().write(body);
            int code = con.getResponseCode();
            con.getInputStream().close();
            if (code >= 300 && code != 429) log.warning("Webhook returned HTTP " + code);
        } catch (Throwable t) {
            // webhook down / bad URL — ignore, try again next time
        }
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
                default:
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                    else b.append(c);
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
        for (Class<?> k = c; k != null; k = k.getSuperclass()) {
            for (Method m : k.getMethods()) if (m.getName().equals(name) && m.getParameterCount() == 0) return m;
        }
        for (Class<?> k = c; k != null; k = k.getSuperclass()) {
            for (Method m : k.getDeclaredMethods()) if (m.getName().equals(name) && m.getParameterCount() == 0) return m;
        }
        return null;
    }

    private static String fmt(double d) { return String.format("%.1f", d); }
    private static String mib(long b) { return (b / 1048576) + " MiB"; }
}
