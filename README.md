# vic-theme

## Vic Theme (Blueprint extension for Pterodactyl)

Source of the extension is in this repo root (`conf.yml`, `dashboard/`, `admin/`).
Built package: `releases/victheme-1.18.0.blueprint`.

Install on a panel (test on a copy first):

    # upload the .blueprint to /var/www/pterodactyl as victheme.blueprint
    blueprint -install victheme

## Version changer
A "Versions" tab on every server: pick software (Paper, Purpur, Folia, Vanilla, Fabric, Velocity, BungeeCord, ...) and any version/build from the MCJars API, then install in one click. Uses only the panel client API, no Wings change.

## Player manager
A "Players" tab: online players (via console `list`), all players seen, operators, whitelist, bans and IP bans, with op/de-op, whitelist, gamemode, kick, ban and unban actions.
