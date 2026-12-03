package org.bukkit.plugin.java;
/* Compile-time stub ONLY — never packaged. Real Paper/Spigot class is used at
   runtime. Only methods we override or call directly are declared, with the
   exact return types so runtime linking resolves to the real methods.
   getServer()/getConfig()/etc. are reached by reflection, so they are absent
   here on purpose. */
public abstract class JavaPlugin {
    public void onEnable() {}
    public void onDisable() {}
    public java.util.logging.Logger getLogger() { return java.util.logging.Logger.getLogger("stub"); }
    public java.io.File getDataFolder() { return new java.io.File("."); }
}
