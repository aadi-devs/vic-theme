# vic-theme

## Vic Theme (Blueprint extension for Pterodactyl)

Source of the extension is in this repo root (`conf.yml`, `dashboard/`, `admin/`).
Built package: `releases/victheme-1.19.0.blueprint`.

Install on a panel (test on a copy first):

    # upload the .blueprint to /var/www/pterodactyl as victheme.blueprint
    blueprint -install victheme

## Version changer
A "Versions" tab on every server: pick software (Paper, Purpur, Folia, Vanilla, Fabric, Velocity, BungeeCord, ...) and any version/build from the MCJars API, then install in one click. Uses only the panel client API, no Wings change.

## Player manager
A "Players" tab: online players (via console `list`), all players seen, operators, whitelist, bans and IP bans, with op/de-op, whitelist, gamemode, kick, ban and unban actions.

## SFTP importer
An "Import" tab: connect to any remote SFTP (old host, VPS), scan a folder, tick what to bring over, and copy it into the server with progress, pause/resume and per-file errors. Runs through a Blueprint client route (routers/client.php) using the panel's phpseclib and Wings; credentials are never stored; private/local addresses are refused.
