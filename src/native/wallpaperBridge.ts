import { Capacitor, registerPlugin } from '@capacitor/core';
import type { WallpaperConfig } from '../types/wallpaper';

interface GrassWallpaperNativePlugin {
  syncConfig(options: { config: WallpaperConfig }): Promise<{ synced: boolean }>;
  openWallpaperPicker(options: { config: WallpaperConfig }): Promise<{ opened: boolean }>;
  requestBackgroundKeepAlive(): Promise<{ alreadyIgnoring: boolean }>;
  getStatus(): Promise<{
    isActiveWallpaper: boolean;
    ignoringBatteryOptimizations: boolean;
  }>;
}

const GrassWallpaperNative = registerPlugin<GrassWallpaperNativePlugin>('GrassWallpaper');

export function isNativeAndroidApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function syncNativeWallpaperConfig(config: WallpaperConfig): Promise<void> {
  if (!isNativeAndroidApp()) return;
  try {
    await GrassWallpaperNative.syncConfig({ config });
  } catch {
    // Ignore when running outside native container
  }
}

export async function openNativeWallpaperPicker(config: WallpaperConfig): Promise<boolean> {
  if (!isNativeAndroidApp()) return false;
  try {
    const res = await GrassWallpaperNative.openWallpaperPicker({ config });
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export async function requestAndroidBackgroundKeepAlive(): Promise<boolean> {
  if (!isNativeAndroidApp()) return false;
  try {
    const res = await GrassWallpaperNative.requestBackgroundKeepAlive();
    return Boolean(res?.alreadyIgnoring);
  } catch {
    return false;
  }
}

export async function getNativeWallpaperStatus(): Promise<{
  isActiveWallpaper: boolean;
  ignoringBatteryOptimizations: boolean;
} | null> {
  if (!isNativeAndroidApp()) return null;
  try {
    return await GrassWallpaperNative.getStatus();
  } catch {
    return null;
  }
}
