package com.grasslive.wallpaper;

import android.app.WallpaperInfo;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "GrassWallpaper")
public class GrassWallpaperPlugin extends Plugin {

    @PluginMethod
    public void syncConfig(PluginCall call) {
        JSObject config = call.getObject("config");
        if (config != null) {
            WallpaperPrefs.saveFromJS(getContext(), config);
        }
        JSObject ret = new JSObject();
        ret.put("synced", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void openWallpaperPicker(PluginCall call) {
        JSObject config = call.getObject("config");
        if (config != null) {
            WallpaperPrefs.saveFromJS(getContext(), config);
        }

        Context ctx = getContext();
        boolean opened = false;
        try {
            Intent intent = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
            intent.putExtra(
                WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                new ComponentName(ctx, GrassWallpaperService.class)
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(intent);
            opened = true;
        } catch (Exception primaryEx) {
            try {
                Intent fallback = new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(fallback);
                opened = true;
            } catch (Exception ignored) {
                opened = false;
            }
        }

        JSObject ret = new JSObject();
        ret.put("opened", opened);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBackgroundKeepAlive(PluginCall call) {
        Context ctx = getContext();
        boolean alreadyIgnoring = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            alreadyIgnoring = pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
            if (!alreadyIgnoring) {
                try {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getActivity().startActivity(intent);
                } catch (Exception ignored) {
                    // Fallback to general battery optimization list
                    try {
                        Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                        fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getActivity().startActivity(fallback);
                    } catch (Exception ignoredAgain) {
                    }
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("alreadyIgnoring", alreadyIgnoring);
        call.resolve(ret);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        WallpaperManager wm = WallpaperManager.getInstance(ctx);
        WallpaperInfo info = wm != null ? wm.getWallpaperInfo() : null;
        boolean isActive = info != null &&
            ctx.getPackageName().equals(info.getPackageName()) &&
            GrassWallpaperService.class.getName().equals(info.getServiceName());

        boolean ignoringBattery = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            ignoringBattery = pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        }

        JSObject ret = new JSObject();
        ret.put("isActiveWallpaper", isActive);
        ret.put("ignoringBatteryOptimizations", ignoringBattery);
        call.resolve(ret);
    }
}
