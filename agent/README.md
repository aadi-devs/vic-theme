# DreamNodes Monitor

A tiny host-side performance agent for Minecraft servers (Spigot / Paper / Purpur
and forks). It samples TPS, tick time (MSPT), heap memory and player count, runs a
light sampling profiler of the server thread to see which plugins eat the most
tick time, and posts a heartbeat plus lag / TPS / memory alerts straight to a
Discord webhook.

Everything that touches the server API is done by reflection, so one jar runs on
any 1.13+ server and never breaks on a version bump.

## Build

Needs a JDK 17+. The `stub/` folder is a compile-only shim and is **not** packaged
— the real server classes are used at runtime.

```
./build.sh      # produces DreamNodesMonitor.jar
```

## Config — `plugins/DreamNodesMonitor/config.yml`

```yaml
enabled: true
webhook: ""                 # Discord webhook that receives alerts
server-name: "Server"       # shown in every message
tps-warn: 17.0              # alert when TPS drops below this
mspt-warn: 50.0            # alert when average tick time (ms) goes above this
mem-warn-percent: 92        # alert when heap usage reaches this %
sample-ms: 100              # profiler sample interval
heartbeat-minutes: 60       # 0 disables the hourly report
alert-cooldown-seconds: 300 # min gap between alerts of one kind
```

## Install on every server, and keep it there

Customers have SFTP access, so a file on a running server can never be made truly
undeletable. The reliable approach is to **re-create it on every boot** from the
egg's startup command, so deleting it only lasts until the next restart, and the
webhook is locked in the egg (not editable by the customer).

Add two locked variables to the egg: `MONITOR_JAR_URL` (a URL you host the jar at)
and `MONITOR_WEBHOOK` (your Discord webhook). Then prepend this to the egg's
**Startup Command**, before `java`:

```
mkdir -p plugins plugins/DreamNodesMonitor; \
curl -fsSL "${MONITOR_JAR_URL}" -o plugins/DreamNodesMonitor.jar || true; \
printf 'enabled: true\nwebhook: "%s"\nserver-name: "%s"\n' "${MONITOR_WEBHOOK}" "${P_SERVER_UUID}" > plugins/DreamNodesMonitor/config.yml; \
```

Mark both variables **not user-viewable / not user-editable** in the egg so the
customer cannot read or change the webhook. The jar and its config are rewritten
on every start, so a deleted jar or an edited config is restored on the next boot.

For brand-new servers, also drop the same `curl` line into the egg **Install
Script** so the jar is present on first boot.

### Honest limits
- A customer who never restarts can delete the jar and stay unmonitored until the
  next restart. Crash / out-of-memory / offline alerts are better handled by the
  panel itself (phase 2), because a crashed plugin can't report its own crash.
- The profiler attributes server-thread stack samples to the plugin highest in the
  stack. It's a good "who's heavy" signal, not a full Spark profile.
