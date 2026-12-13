import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  EyeOff,
  Eye,
  Wind,
  Wallpaper,
  X,
} from 'lucide-react';
import { GrassCanvas } from './engine/GrassCanvas';
import { formatDayFraction } from './engine/SunCalculator';
import { computeAdaptiveUiTheme, presetToDayFraction } from './engine/skyColors';
import { CustomizerPanel } from './components/CustomizerPanel';
import { AndroidLauncherOverlay } from './components/AndroidLauncherOverlay';
import { AndroidCodeModal } from './components/AndroidCodeModal';
import {
  isNativeAndroidApp,
  openNativeWallpaperPicker,
  requestAndroidBackgroundKeepAlive,
  syncNativeWallpaperConfig,
} from './native/wallpaperBridge';
import {
  CLASSIC_ICS_DEFAULTS,
  type SkyPhaseState,
  type SkyPreset,
  type WallpaperConfig,
} from './types/wallpaper';

const STORAGE_KEY = 'grass-live-wallpaper-config-v2';

function loadSavedConfig(): WallpaperConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return CLASSIC_ICS_DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<WallpaperConfig>;
    return { ...CLASSIC_ICS_DEFAULTS, ...parsed, skyPreset: 'auto' };
  } catch {
    return CLASSIC_ICS_DEFAULTS;
  }
}

export default function App() {
  const [config, setConfig] = useState<WallpaperConfig>(loadSavedConfig);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [uiHidden, setUiHidden] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [skyWebOpen, setSkyWebOpen] = useState(false);
  const [skyPhase, setSkyPhase] = useState<SkyPhaseState | null>(null);
  const [launcherPage, setLauncherPage] = useState(2);
  const [gustTrigger, setGustTrigger] = useState(0);
  const [showHint, setShowHint] = useState(true);
  const isNativeAndroid = isNativeAndroidApp();

  const uiTheme = useMemo(() => computeAdaptiveUiTheme(skyPhase), [skyPhase]);

  const themeVars = useMemo(
    () =>
      ({
        '--ui-slider-track': uiTheme.sliderTrack,
        '--ui-accent': uiTheme.accentColor,
        '--ui-accent-hover': uiTheme.accentHoverColor,
        '--ui-accent-soft': uiTheme.accentSoftBg,
        '--ui-accent-border': uiTheme.accentBorder,
        '--ui-accent-fg': uiTheme.accentFg,
        '--ui-slider-thumb-border': uiTheme.sliderThumbBorder,
        '--ui-scroll-thumb': uiTheme.scrollThumb,
        '--ui-header-bg': uiTheme.headerBg,
        '--ui-header-border': uiTheme.headerBorder,
        '--ui-header-text': uiTheme.headerText,
        '--ui-header-muted': uiTheme.headerMuted,
        '--ui-pill-bg': uiTheme.pillBg,
        '--ui-pill-active-bg': uiTheme.pillActiveBg,
        '--ui-pill-active-text': uiTheme.pillActiveText,
        '--ui-btn-bg': uiTheme.buttonBg,
        '--ui-btn-hover': uiTheme.buttonHoverBg,
        '--ui-btn-fg': uiTheme.buttonText,
        '--ui-drawer-bg': uiTheme.drawerBg,
        '--ui-drawer-sheer': uiTheme.drawerSheerBg,
        '--ui-drawer-md': uiTheme.drawerDesktopBg,
        '--ui-drawer-border': uiTheme.drawerBorder,
        '--ui-card-bg': uiTheme.cardBg,
        '--ui-card-border': uiTheme.cardBorder,
        '--ui-text': uiTheme.textPrimary,
        '--ui-text-secondary': uiTheme.textSecondary,
        '--ui-text-muted': uiTheme.textMuted,
        '--ui-clock-color': uiTheme.clockColor,
        '--ui-clock-sub': uiTheme.clockSubColor,
        '--ui-clock-shadow': uiTheme.clockShadow,
        '--ui-hint-bg': uiTheme.hintBg,
        '--ui-hint-border': uiTheme.hintBorder,
        '--ui-hint-text': uiTheme.hintText,
        '--ui-label-shadow': uiTheme.labelShadow,
      }) as React.CSSProperties,
    [uiTheme]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
    if (isNativeAndroid) {
      void syncNativeWallpaperConfig(config);
    }
  }, [config, isNativeAndroid]);

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 6500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setUiHidden((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (skyWebOpen) setSkyWebOpen(false);
        else if (codeModalOpen) setCodeModalOpen(false);
        else if (drawerOpen) setDrawerOpen(false);
        else if (uiHidden) setUiHidden(false);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setGustTrigger((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [skyWebOpen, codeModalOpen, drawerOpen, uiHidden]);

  const updateConfig = useCallback((patch: Partial<WallpaperConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    setConfig(CLASSIC_ICS_DEFAULTS);
  }, []);

  const handleQuickPreset = useCallback(
    (preset: SkyPreset | 'realtime') => {
      if (preset === 'realtime') {
        updateConfig({ timeMode: 'realtime', skyPreset: 'auto' });
        return;
      }
      if (preset === 'auto') {
        updateConfig({ timeMode: 'cycle', skyPreset: 'auto' });
        return;
      }
      const bounds = skyPhase
        ? {
            dawn: skyPhase.dawn,
            morning: skyPhase.morning,
            afternoon: skyPhase.afternoon,
            dusk: skyPhase.dusk,
          }
        : { dawn: 0.25, morning: 0.333, afternoon: 0.667, dusk: 0.77 };
      const target = presetToDayFraction(preset, bounds);
      updateConfig({
        timeMode: 'manual',
        skyPreset: 'auto',
        manualTime: target ?? config.manualTime,
      });
    },
    [config.manualTime, skyPhase, updateConfig]
  );

  const quickPresets: Array<{ id: SkyPreset | 'realtime'; label: string }> = [
    { id: 'realtime', label: 'Live' },
    { id: 'auto', label: 'Cycle' },
    { id: 'night', label: 'Night' },
    { id: 'sunrise', label: 'Sunrise' },
    { id: 'day', label: 'Day' },
    { id: 'sunset', label: 'Sunset' },
  ];

  const activeFraction = skyPhase ? skyPhase.dayFraction : config.manualTime;
  const formattedTime = formatDayFraction(activeFraction, config.use24HourClock);

  return (
    <main
      style={themeVars}
      className="relative w-screen h-[100dvh] overflow-hidden select-none"
      onPointerDown={() => {
        if (showHint) setShowHint(false);
      }}
    >
      {/* 60fps Interactive Live Grass Canvas (tap/click closes Customize drawer) */}
      <div
        className="fixed inset-0"
        onPointerDown={() => {
          if (drawerOpen) setDrawerOpen(false);
        }}
      >
        <GrassCanvas
          config={config}
          pageOffset={launcherPage / 4}
          gustTrigger={gustTrigger}
          onPhaseUpdate={setSkyPhase}
        />
      </div>

      {/* Minimal Floating Wallpaper Clock (color adapts smoothly to sky brightness) */}
      {config.showWallpaperClock && !config.showLauncherPreview && (
        <div
          className={`fixed left-5 sm:left-10 z-10 pointer-events-none transition-all duration-300 [text-shadow:var(--ui-clock-shadow)] ${
            uiHidden ? 'top-8' : 'top-20 sm:top-24'
          } ${drawerOpen ? 'opacity-20 md:opacity-100' : 'opacity-100'}`}
        >
          <div className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight tabular-nums text-[var(--ui-clock-color)] transition-colors duration-300">
            {formattedTime}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--ui-clock-sub)] transition-colors duration-300">
            <span className="w-2 h-2 rounded-full bg-[var(--ui-accent)] transition-colors duration-300" />
            <span>{skyPhase?.phaseName ?? 'Night'}</span>
            <span aria-hidden="true">·</span>
            <span>
              {`(${
                config.timeMode === 'realtime'
                  ? 'Live Clock'
                  : config.timeMode === 'cycle'
                    ? 'Day Cycle'
                    : 'Manual'
              })`}
            </span>
          </div>
        </div>
      )}

      {/* Optional Android Home Screen Preview */}
      {config.showLauncherPreview && !uiHidden && (
        <AndroidLauncherOverlay
          pageIndex={launcherPage}
          onSelectPage={setLauncherPage}
        />
      )}

      {/* Top Bar */}
      {!uiHidden ? (
        <header className="fixed top-0 left-0 right-0 z-20 h-14 px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-4 bg-[var(--ui-header-bg)] backdrop-blur-md border-b border-[var(--ui-header-border)] text-[var(--ui-header-text)] transition-colors duration-300">
          {/* Zone 1: Logo + Wordmark (clickable to open Sky Time Slider; wordmark hides on mobile in Android APK so icon + Set Wallpaper stay visible) */}
          <button
            type="button"
            onClick={() => setSkyWebOpen(true)}
            title="Open Sky Time Slider"
            aria-label="Open Sky Time Slider"
            className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0 rounded-lg p-1 hover:bg-[var(--ui-pill-bg)] transition-colors duration-200 cursor-pointer"
          >
            <img
              src="/assets/mainicon/live_grass_wallpaper-logo-128_c29203dd.png"
              alt="Grass Live logo"
              referrerPolicy="no-referrer"
              className="w-7 h-7 shrink-0"
            />
            <span
              className={`${
                isNativeAndroid ? 'hidden sm:inline' : 'inline'
              } text-sm sm:text-base font-bold tracking-tight text-[var(--ui-header-text)] whitespace-nowrap shrink-0 transition-colors duration-300`}
            >
              Grass Live
            </span>
          </button>

          {/* Zone 2: Quick Sky Atmosphere Selector (Desktop/Tablet) */}
          <nav
            aria-label="Sky atmosphere presets"
            className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[var(--ui-pill-bg)] transition-colors duration-300"
          >
            {quickPresets.map((item) => {
              const active =
                item.id === 'realtime'
                  ? config.timeMode === 'realtime'
                  : item.id === 'auto'
                    ? config.timeMode === 'cycle'
                    : config.timeMode === 'manual' &&
                      skyPhase?.phaseName.toLowerCase() === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleQuickPreset(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-200 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] shadow-sm'
                      : 'text-[var(--ui-header-muted)] hover:text-[var(--ui-header-text)] hover:bg-[var(--ui-pill-bg)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            {isNativeAndroid && (
              <button
                type="button"
                onClick={() => void openNativeWallpaperPicker(config)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-[var(--ui-pill-bg)] hover:bg-[var(--ui-pill-active-bg)] border border-[var(--ui-header-border)] text-[var(--ui-header-text)] text-xs font-semibold transition-colors duration-200 whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[40px]"
              >
                <Wallpaper className="w-3.5 h-3.5 text-[var(--ui-accent)] transition-colors duration-300" />
                <span>Set Wallpaper</span>
              </button>
            )}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {!isNativeAndroid && (
                <a
                  href="https://github.com/rajprajapati2001/Grass-Live-Wallpaper/raw/refs/heads/main/android/app/build/outputs/apk/release/app-release.apk"
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  title="Download Android APK"
                  aria-label="Download Android APK"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[var(--ui-pill-bg)] hover:bg-[var(--ui-pill-active-bg)] text-[var(--ui-header-text)] transition-colors duration-200"
                >
<svg
  viewBox="0 0 413.137 413.137"
  fill="currentColor"
  aria-hidden="true"
  className="w-4 h-4"
>
  <g>
    <path d="M311.358 136.395H101.779a8.441 8.441 0 0 0-8.441 8.441v175.749a8.441 8.441 0 0 0 8.441 8.441h37.363v59.228c0 13.742 11.14 24.883 24.883 24.883s24.883-11.14 24.883-24.883v-59.228h34.803v59.228c0 13.742 11.14 24.883 24.883 24.883s24.883-11.14 24.883-24.883v-59.228h37.882a8.441 8.441 0 0 0 8.441-8.441V144.836a8.441 8.441 0 0 0-8.441-8.441zM57.856 136.354c-13.742 0-24.883 11.14-24.883 24.883v101.065c0 13.742 11.14 24.883 24.883 24.883s24.883-11.14 24.883-24.883V161.237c-.001-13.742-11.141-24.883-24.883-24.883zm297.425 0c-13.742 0-24.883 11.14-24.883 24.883v101.065c0 13.742 11.14 24.883 24.883 24.883s24.883-11.14 24.883-24.883V161.237c0-13.742-11.14-24.883-24.883-24.883zM103.475 124.069h205.692c5.366 0 9.368-4.943 8.266-10.195-6.804-32.428-27.45-59.756-55.465-75.543l17.584-31.727a4.415 4.415 0 0 0-1.734-6.045 4.413 4.413 0 0 0-6.046 1.734l-17.717 31.966c-14.511-6.734-30.683-10.495-47.734-10.495s-33.224 3.761-47.735 10.495L140.869 2.292a4.415 4.415 0 0 0-6.045-1.734 4.415 4.415 0 0 0-1.734 6.045l17.584 31.727c-28.015 15.788-48.661 43.115-55.465 75.544-1.103 5.252 2.899 10.195 8.266 10.195zm164.222-47.283a9.565 9.565 0 1 1-19.13 0 9.565 9.565 0 0 1 19.13 0zm-113.189-9.565a9.565 9.565 0 1 1 0 19.13 9.565 9.565 0 0 1 0-19.13z" />
  </g>
</svg>
                </a>
              )}
              <button
                type="button"
                onClick={() => setGustTrigger((n) => n + 1)}
                title="Trigger wind gust (Space)"
                aria-label="Trigger wind gust"
                className="min-w-[36px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center rounded-lg bg-[var(--ui-pill-bg)] hover:bg-[var(--ui-pill-active-bg)] text-[var(--ui-header-text)] transition-colors duration-200"
              >
                <Wind className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setUiHidden(true);
                }}
                title="Pure wallpaper mode (H)"
                aria-label="Hide interface"
                className="min-w-[36px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center rounded-lg bg-[var(--ui-pill-bg)] hover:bg-[var(--ui-pill-active-bg)] text-[var(--ui-header-text)] transition-colors duration-200"
              >
                <EyeOff className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-lg bg-[var(--ui-btn-bg)] hover:bg-[var(--ui-btn-hover)] text-[var(--ui-btn-fg)] text-xs font-semibold transition-colors duration-200 whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[40px] shadow-sm"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Customize</span>
              </button>
            </div>
          </div>
        </header>
      ) : (
        <button
          type="button"
          onClick={() => setUiHidden(false)}
          title="Show controls (H)"
          aria-label="Show controls"
          className="fixed top-4 right-4 z-20 min-w-[44px] min-h-[44px] px-3 flex items-center gap-2 rounded-xl bg-[var(--ui-header-bg)] backdrop-blur-md border border-[var(--ui-header-border)] text-xs font-medium text-[var(--ui-header-text)] opacity-60 hover:opacity-100 transition-all duration-200"
        >
          <Eye className="w-4 h-4" />
          <span className="hidden sm:inline">Controls</span>
        </button>
      )}

      {/* Quiet interaction hint */}
      {showHint && !uiHidden && !drawerOpen && (
        <div className="fixed bottom-4 left-4 right-4 sm:right-auto z-10 pointer-events-none px-3.5 py-2 rounded-xl bg-[var(--ui-hint-bg)] backdrop-blur-md border border-[var(--ui-hint-border)] text-xs text-[var(--ui-hint-text)] shadow-lg text-center sm:text-left transition-colors duration-300">
          Drag or tap the meadow to bend blades · Press Space for a wind gust
        </div>
      )}

      {/* Customization Drawer */}
      {!uiHidden && (
        <CustomizerPanel
          open={drawerOpen}
          config={config}
          skyPhase={skyPhase}
          isNativeAndroid={isNativeAndroid}
          onChange={updateConfig}
          onReset={handleReset}
          onClose={() => setDrawerOpen(false)}
          onOpenAndroidCode={() => setCodeModalOpen(true)}
          onTriggerGust={() => setGustTrigger((n) => n + 1)}
          onSetWallpaper={() => void openNativeWallpaperPicker(config)}
          onRequestKeepAlive={() => void requestAndroidBackgroundKeepAlive()}
        />
      )}

      {/* Modern Android 14+ Kotlin / GLSL Code Modal */}
      <AndroidCodeModal
        open={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
      />

      {/* Simple Sky Time Slider HTML overlay */}
      {skyWebOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950">
          <iframe
            src="/assets/skyweb/index.html"
            title="Sky Time Slider"
            className="w-full h-full border-0 block"
          />
          <button
            type="button"
            onClick={() => setSkyWebOpen(false)}
            aria-label="Close Sky Time Slider"
            title="Close"
            className="fixed top-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-black/45 hover:bg-black/70 text-white backdrop-blur-md border border-white/25 shadow-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </main>
  );
}
