#!/usr/bin/env bash
# Build DreamNodesMonitor.jar (needs a JDK 17+). The stub is compile-only and is
# NOT packaged; the real Paper/Spigot classes are used at runtime.
set -e
cd "$(dirname "$0")"
rm -rf out && mkdir out
javac --release 17 -d out -cp stub src/cloud/dreamnodes/monitor/MonitorPlugin.java stub/org/bukkit/plugin/java/JavaPlugin.java
cp plugin.yml out/plugin.yml
( cd out && jar cf ../DreamNodesMonitor.jar cloud plugin.yml )
echo "built DreamNodesMonitor.jar"
