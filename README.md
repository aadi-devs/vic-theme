# vic-theme

## Vic Theme (Blueprint extension for Pterodactyl)

Source of the extension is in this repo root (`conf.yml`, `dashboard/`, `admin/`).
Built package: `releases/victheme-1.20.1.blueprint`.

Install on a panel (test on a copy first):

    # upload the .blueprint to /var/www/pterodactyl as victheme.blueprint
    blueprint -install victheme

## Version changer
A "Versions" tab on every server: pick software (Paper, Purpur, Folia, Vanilla, Fabric, Velocity, BungeeCord, ...) and any version/build from the MCJars API, then install in one click. Uses only the panel client API, no Wings change.

## Player manager
A "Players" tab: online players (via console `list`), all players seen, operators, whitelist, bans and IP bans, with op/de-op, whitelist, gamemode, kick, ban and unban actions.

## SFTP importer
An "Import" tab: connect to any remote SFTP (old host, VPS), scan a folder, tick what to bring over, and copy it into the server with progress, pause/resume and per-file errors. Runs through a Blueprint client route (routers/client.php) using the panel's phpseclib and Wings; credentials are never stored; private/local addresses are refused.

## Performance tab + crash alerts
A "Performance" tab on each server: live CPU, memory, disk and network graphs from the console websocket stats stream (client-only).

Panel-side crash/OOM alerts run every minute via a Blueprint schedule (`console/watch.php`). Setup:
1. Edit `storage/dreamnodes-monitor.json` on the panel (created on first run): set `enabled: true` and your Discord `webhook`.
2. Ensure Pterodactyl's scheduler cron is active (`* * * * * php /var/www/pterodactyl/artisan schedule:run`).
Crashes are distinguished from clean stops by checking `server:power.*` activity in the last 3 minutes; node-unreachable is not treated as a crash. If memory was ≥ `oom_percent` just before the crash, it's flagged as a likely OOM.

## 1.22.0 — in-panel Spark view
The Performance tab now shows a full Spark-style view from the monitor plugin: TPS (1/5/15m), tick-time min/median/95th/max, CPU (process+system+load), heap + GC, threads, players, per-world entities/chunks, per-plugin tick share, and last crash. The plugin (v1.1.0) writes `plugins/DreamNodesMonitor/metrics.json` every few seconds; the tab reads it via the file API. Re-host the updated jar so servers pull it.

## 1.22.0 — Plugin & Mod manager
A "Plugins" tab: browse Modrinth for plugins (Paper/Spigot/Purpur/Bukkit/Folia/Velocity/BungeeCord/Waterfall) and mods (Fabric/Forge/NeoForge/Quilt), filtered by Minecraft version. One-click install latest or pick a specific version (shows compatible MC versions, release/beta/alpha, date, downloads). Installed tab lists the jars in /plugins or /mods with one-click Update (newer compatible version) and Remove. Installs go into the right folder via the file API; tracked in a small manifest (.dreamnodes-plugins.json) so updates are one click. All client-side + file API, no backend.
