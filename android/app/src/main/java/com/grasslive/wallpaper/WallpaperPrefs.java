package com.grasslive.wallpaper;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;

public final class WallpaperPrefs {
    public static final String PREFS_NAME = "grass_live_prefs";

    public final String timeMode;
    public final float manualTime;
    public final float cycleDurationSec;
    public final int bladeCount;
    public final float bladeHeightScale;
    public final float bladeThickness;
    public final float windSpeed;
    public final float windStrength;
    public final float springStiffness;
    public final String palette;
    public final boolean starTwinkle;
    public final String touchMode;
    public final float touchRadius;
    public final float touchForce;
    public final boolean touchBurst;
    public final boolean touchRippleGlow;
    public final String particleType;
    public final int particleDensity;
    public final float particleGlow;
    public final String parallaxMode;

    private WallpaperPrefs(
        String timeMode,
        float manualTime,
        float cycleDurationSec,
        int bladeCount,
        float bladeHeightScale,
        float bladeThickness,
        float windSpeed,
        float windStrength,
        float springStiffness,
        String palette,
        boolean starTwinkle,
        String touchMode,
        float touchRadius,
        float touchForce,
        boolean touchBurst,
        boolean touchRippleGlow,
        String particleType,
        int particleDensity,
        float particleGlow,
        String parallaxMode
    ) {
        this.timeMode = timeMode;
        this.manualTime = manualTime;
        this.cycleDurationSec = cycleDurationSec;
        this.bladeCount = bladeCount;
        this.bladeHeightScale = bladeHeightScale;
        this.bladeThickness = bladeThickness;
        this.windSpeed = windSpeed;
        this.windStrength = windStrength;
        this.springStiffness = springStiffness;
        this.palette = palette;
        this.starTwinkle = starTwinkle;
        this.touchMode = touchMode;
        this.touchRadius = touchRadius;
        this.touchForce = touchForce;
        this.touchBurst = touchBurst;
        this.touchRippleGlow = touchRippleGlow;
        this.particleType = particleType;
        this.particleDensity = particleDensity;
        this.particleGlow = particleGlow;
        this.parallaxMode = parallaxMode;
    }

    public static WallpaperPrefs load(Context context) {
        SharedPreferences sp = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return new WallpaperPrefs(
            sp.getString("timeMode", "realtime"),
            sp.getFloat("manualTime", 0.72f),
            sp.getFloat("cycleDurationSec", 45f),
            sp.getInt("bladeCount", 340),
            sp.getFloat("bladeHeightScale", 1.0f),
            sp.getFloat("bladeThickness", 1.0f),
            sp.getFloat("windSpeed", 1.0f),
            sp.getFloat("windStrength", 1.0f),
            sp.getFloat("springStiffness", 1.0f),
            sp.getString("palette", "classic"),
            sp.getBoolean("starTwinkle", true),
            sp.getString("touchMode", "part"),
            sp.getFloat("touchRadius", 150f),
            sp.getFloat("touchForce", 1.25f),
            sp.getBoolean("touchBurst", true),
            sp.getBoolean("touchRippleGlow", true),
            sp.getString("particleType", "fireflies"),
            sp.getInt("particleDensity", 48),
            sp.getFloat("particleGlow", 1.0f),
            sp.getString("parallaxMode", "interactive")
        );
    }

    public static void saveFromJS(Context context, JSObject cfg) {
        if (cfg == null) return;
        SharedPreferences.Editor ed = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit();
        ed.putString("timeMode", cfg.getString("timeMode", "realtime"));
        ed.putFloat("manualTime", (float) cfg.optDouble("manualTime", 0.72));
        ed.putFloat("cycleDurationSec", (float) cfg.optDouble("cycleDurationSec", 45.0));
        ed.putInt("bladeCount", cfg.optInt("bladeCount", 340));
        ed.putFloat("bladeHeightScale", (float) cfg.optDouble("bladeHeightScale", 1.0));
        ed.putFloat("bladeThickness", (float) cfg.optDouble("bladeThickness", 1.0));
        ed.putFloat("windSpeed", (float) cfg.optDouble("windSpeed", 1.0));
        ed.putFloat("windStrength", (float) cfg.optDouble("windStrength", 1.0));
        ed.putFloat("springStiffness", (float) cfg.optDouble("springStiffness", 1.0));
        ed.putString("palette", cfg.getString("palette", "classic"));
        ed.putBoolean("starTwinkle", cfg.optBoolean("starTwinkle", true));
        ed.putString("touchMode", cfg.getString("touchMode", "part"));
        ed.putFloat("touchRadius", (float) cfg.optDouble("touchRadius", 150.0));
        ed.putFloat("touchForce", (float) cfg.optDouble("touchForce", 1.25));
        ed.putBoolean("touchBurst", cfg.optBoolean("touchBurst", true));
        ed.putBoolean("touchRippleGlow", cfg.optBoolean("touchRippleGlow", true));
        ed.putString("particleType", cfg.getString("particleType", "fireflies"));
        ed.putInt("particleDensity", cfg.optInt("particleDensity", 48));
        ed.putFloat("particleGlow", (float) cfg.optDouble("particleGlow", 1.0));
        ed.putString("parallaxMode", cfg.getString("parallaxMode", "interactive"));
        ed.apply();
    }
}
