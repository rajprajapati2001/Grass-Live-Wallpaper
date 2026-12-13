import React, { useState } from 'react';
import {
  X,
  Sun,
  Wind,
  Sparkles,
  Smartphone,
  RotateCcw,
  Code2,
  Eye,
  Wallpaper,
  BatteryCharging,
} from 'lucide-react';
import { formatDayFraction } from '../engine/SunCalculator';
import { GRASS_PALETTES, presetToDayFraction } from '../engine/skyColors';
import {
  CLASSIC_ICS_DEFAULTS,
  type GrassPaletteId,
  type ParallaxMode,
  type ParticleType,
  type SkyPhaseState,
  type SkyPreset,
  type TimeMode,
  type TouchEffectMode,
  type WallpaperConfig,
} from '../types/wallpaper';

interface CustomizerPanelProps {
  open: boolean;
  config: WallpaperConfig;
  skyPhase: SkyPhaseState | null;
  isNativeAndroid: boolean;
  onChange: (patch: Partial<WallpaperConfig>) => void;
  onReset: () => void;
  onClose: () => void;
  onOpenAndroidCode: () => void;
  onTriggerGust: () => void;
  onSetWallpaper: () => void;
  onRequestKeepAlive: () => void;
}

type DrawerTab = 'atmosphere' | 'wind' | 'touch' | 'display';

const SliderRow: React.FC<{
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  onAdjustStart?: () => void;
  onAdjustEnd?: () => void;
}> = ({
  label,
  valueText,
  value,
  min,
  max,
  step,
  onChange,
  onAdjustStart,
  onAdjustEnd,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs [text-shadow:var(--ui-label-shadow)]">
      <span className="text-[var(--ui-text)] font-medium transition-colors duration-200">{label}</span>
      <span className="font-mono tabular-nums text-[var(--ui-accent)] font-semibold transition-colors duration-200">
        {valueText}
      </span>
    </div>
    <input
      type="range"
      className="wallpaper-slider"
      min={min}
      max={max}
      step={step}
      value={value}
      onPointerDown={onAdjustStart}
      onPointerUp={onAdjustEnd}
      onPointerCancel={onAdjustEnd}
      onTouchStart={onAdjustStart}
      onTouchEnd={onAdjustEnd}
      onTouchCancel={onAdjustEnd}
      onChange={(e) => onChange(parseFloat(e.target.value))}
    />
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}> = ({ label, description, checked, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onToggle(!checked)}
    className="w-full flex items-center justify-between gap-3 py-2 text-left group min-h-[44px]"
  >
    <div className="min-w-0">
      <div className="text-xs font-medium text-[var(--ui-text-secondary)] group-hover:text-[var(--ui-text)] transition-colors duration-200">
        {label}
      </div>
      {description && (
        <div className="text-[11px] text-[var(--ui-text-muted)] mt-0.5 transition-colors duration-200">
          {description}
        </div>
      )}
    </div>
    <span
      className={`w-10 h-6 rounded-full p-0.5 transition-colors duration-200 shrink-0 ${
        checked ? 'bg-[var(--ui-btn-bg)]' : 'bg-[var(--ui-pill-bg)]'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-[var(--ui-btn-fg)] shadow transition-transform duration-150 ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </span>
  </button>
);

export const CustomizerPanel: React.FC<CustomizerPanelProps> = ({
  open,
  config,
  skyPhase,
  isNativeAndroid,
  onChange,
  onReset,
  onClose,
  onOpenAndroidCode,
  onTriggerGust,
  onSetWallpaper,
  onRequestKeepAlive,
}) => {
  const [tab, setTab] = useState<DrawerTab>('atmosphere');
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [peekTransparent, setPeekTransparent] = useState(false);

  if (!open) return null;

  const activeFraction = skyPhase ? skyPhase.dayFraction : config.manualTime;
  const activeBoundaries = skyPhase
    ? {
        dawn: skyPhase.dawn,
        morning: skyPhase.morning,
        afternoon: skyPhase.afternoon,
        dusk: skyPhase.dusk,
      }
    : { dawn: 0.25, morning: 0.333, afternoon: 0.667, dusk: 0.77 };

  const handleSelectSkyPreset = (preset: SkyPreset) => {
    if (preset === 'auto') {
      onChange({ skyPreset: 'auto', timeMode: 'cycle' });
      return;
    }
    const targetFraction = presetToDayFraction(preset, activeBoundaries);
    onChange({
      skyPreset: 'auto',
      timeMode: 'manual',
      manualTime: targetFraction ?? config.manualTime,
    });
  };

  const mobileSheerClass =
    isAdjusting || peekTransparent
      ? 'bg-[var(--ui-drawer-sheer)] backdrop-blur-[1px]'
      : 'bg-[var(--ui-drawer-bg)] backdrop-blur-md';

  return (
    <aside
      aria-label="Wallpaper customization settings"
      className={`fixed z-30 bottom-0 left-0 right-0 md:top-16 md:bottom-4 md:left-auto md:right-4 md:w-[376px] max-h-[50vh] sm:max-h-[54vh] md:max-h-[calc(100vh-5rem)] flex flex-col rounded-t-3xl md:rounded-2xl ${mobileSheerClass} md:bg-[var(--ui-drawer-md)] md:backdrop-blur-xl border-t md:border border-[var(--ui-drawer-border)] shadow-2xl text-[var(--ui-text)] overflow-hidden pb-[env(safe-area-inset-bottom)] transition-colors duration-300`}
    >
      {/* Mobile drag handle */}
      <div className="md:hidden pt-2 pb-0.5 flex justify-center shrink-0">
        <span className="w-10 h-1 rounded-full bg-[var(--ui-text-muted)] opacity-55" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 md:py-3 border-b border-[var(--ui-drawer-border)] shrink-0 [text-shadow:var(--ui-label-shadow)]">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--ui-text)] transition-colors duration-200">
            Wallpaper Settings
          </h2>
          <p className="text-[11px] text-[var(--ui-text-muted)] mt-0.5 tabular-nums truncate transition-colors duration-200">
            {`Grass Live Wallpaper • (${
              config.timeMode === 'realtime'
                ? 'Live Clock'
                : config.timeMode === 'cycle'
                  ? 'Day Cycle'
                  : 'Manual'
            })`}
          </p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setPeekTransparent((prev) => !prev)}
            title="Toggle see-through preview"
            aria-label="Toggle see-through preview"
            aria-pressed={peekTransparent}
            className={`md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors ${
              peekTransparent
                ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]'
                : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)] hover:bg-[var(--ui-pill-bg)]'
            }`}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Reset to Classic ICS defaults"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text)] hover:bg-[var(--ui-pill-bg)] transition-colors"
            aria-label="Reset defaults"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text)] hover:bg-[var(--ui-pill-bg)] transition-colors"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="grid grid-cols-4 gap-1 p-1.5 bg-[var(--ui-pill-bg)] border-b border-[var(--ui-drawer-border)] shrink-0 transition-colors duration-300">
        {(
          [
            { id: 'atmosphere', label: 'Sky', icon: Sun },
            { id: 'wind', label: 'Grass', icon: Wind },
            { id: 'touch', label: 'Touch', icon: Sparkles },
            { id: 'display', label: 'Preview', icon: Smartphone },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-lg text-xs font-medium transition-colors duration-200 whitespace-nowrap min-h-[44px] ${
                active
                  ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] shadow-sm'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)] hover:bg-[var(--ui-pill-bg)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="p-4 overflow-y-auto drawer-scroll space-y-5 flex-1">
        {tab === 'atmosphere' && (
          <>
            {/* Live Time & Sky Color Summary */}
            <div className="p-3 rounded-xl bg-[var(--ui-card-bg)] border border-[var(--ui-card-border)] space-y-2.5 transition-colors duration-300">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[var(--ui-text-muted)]">Simulated Sky Time</div>
                  <div className="text-lg sm:text-xl font-semibold font-mono tabular-nums text-[var(--ui-text)] mt-0.5">
                    {formatDayFraction(activeFraction, config.use24HourClock)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-[var(--ui-accent)] transition-colors duration-200">
                    {skyPhase?.phaseName ?? 'Night'}
                  </div>
                  <div className="text-[11px] text-[var(--ui-text-muted)] font-mono tabular-nums mt-0.5">
                    {`Grass ${Math.round((skyPhase?.brightness ?? 0.05) * 100)}%`}
                  </div>
                </div>
              </div>

              {/* Always-available Time of Day Scrubber */}
              <SliderRow
                label="Scrub Time of Day"
                valueText={
                  config.timeMode === 'manual'
                    ? 'Manual'
                    : config.timeMode === 'realtime'
                      ? 'Live'
                      : 'Cycling'
                }
                value={activeFraction}
                min={0}
                max={0.999}
                step={0.002}
                onAdjustStart={() => setIsAdjusting(true)}
                onAdjustEnd={() => setIsAdjusting(false)}
                onChange={(v) =>
                  onChange({
                    timeMode: 'manual',
                    skyPreset: 'auto',
                    manualTime: v,
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ui-text-secondary)]">
                Time Progression
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--ui-pill-bg)]">
                {(
                  [
                    { id: 'cycle', label: 'Day Cycle' },
                    { id: 'realtime', label: 'Live Clock' },
                    { id: 'manual', label: 'Manual' },
                  ] as Array<{ id: TimeMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        timeMode: m.id,
                        skyPreset: 'auto',
                        manualTime:
                          m.id === 'manual' ? activeFraction : config.manualTime,
                      })
                    }
                    className={`py-2 px-1.5 rounded-lg text-xs font-medium transition-colors min-h-[40px] whitespace-nowrap ${
                      config.timeMode === m.id && config.skyPreset === 'auto'
                        ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] shadow-sm'
                        : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {config.timeMode === 'cycle' && config.skyPreset === 'auto' && (
              <SliderRow
                label="Cycle Duration"
                valueText={`${config.cycleDurationSec}s`}
                value={config.cycleDurationSec}
                min={15}
                max={120}
                step={5}
                onAdjustStart={() => setIsAdjusting(true)}
                onAdjustEnd={() => setIsAdjusting(false)}
                onChange={(v) => onChange({ cycleDurationSec: v })}
              />
            )}

            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ui-text-secondary)]">
                Jump to Time Preset
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {(
                  [
                    { id: 'auto', label: 'Cycle' },
                    { id: 'night', label: 'Night' },
                    { id: 'sunrise', label: 'Dawn' },
                    { id: 'day', label: 'Day' },
                    { id: 'sunset', label: 'Dusk' },
                  ] as Array<{ id: SkyPreset; label: string }>
                ).map((preset) => {
                  const isActive =
                    preset.id === 'auto'
                      ? config.timeMode === 'cycle'
                      : config.timeMode === 'manual' &&
                        skyPhase?.phaseName.toLowerCase() === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectSkyPreset(preset.id)}
                      className={`py-2 px-1 rounded-lg text-[11px] sm:text-xs font-medium border transition-colors min-h-[40px] ${
                        isActive
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent-border)] text-[var(--ui-accent)]'
                          : 'bg-[var(--ui-card-bg)] border-[var(--ui-card-border)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-pill-bg)]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ui-text-secondary)]">
                Grass Palette
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(GRASS_PALETTES) as GrassPaletteId[]).map((pid) => {
                  const p = GRASS_PALETTES[pid];
                  const active = config.palette === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onChange({ palette: pid })}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors min-h-[44px] ${
                        active
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent-border)] text-[var(--ui-text)]'
                          : 'bg-[var(--ui-card-bg)] border-[var(--ui-card-border)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-pill-bg)]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/30 shadow-xs"
                        style={{ backgroundColor: p.swatch }}
                      />
                      <span className="truncate">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-1 border-t border-[var(--ui-drawer-border)] space-y-1">
              <ToggleRow
                label="Show Time on Wallpaper"
                description="Display clock and sky phase over the meadow"
                checked={config.showWallpaperClock}
                onToggle={(v) => onChange({ showWallpaperClock: v })}
              />
              <ToggleRow
                label="24-Hour Clock Format"
                description="Switch between 12-hour AM/PM and 24-hour time"
                checked={config.use24HourClock}
                onToggle={(v) => onChange({ use24HourClock: v })}
              />
              <ToggleRow
                label="Twinkling Stars"
                description="Subtle scintillation during night & dawn"
                checked={config.starTwinkle}
                onToggle={(v) => onChange({ starTwinkle: v })}
              />
            </div>
          </>
        )}

        {tab === 'wind' && (
          <>
            <SliderRow
              label="Blade Density"
              valueText={`${config.bladeCount} blades`}
              value={config.bladeCount}
              min={120}
              max={600}
              step={20}
              onAdjustStart={() => setIsAdjusting(true)}
              onAdjustEnd={() => setIsAdjusting(false)}
              onChange={(v) => onChange({ bladeCount: v })}
            />
            <SliderRow
              label="Blade Height"
              valueText={`${Math.round(config.bladeHeightScale * 100)}%`}
              value={config.bladeHeightScale}
              min={0.6}
              max={1.45}
              step={0.05}
              onAdjustStart={() => setIsAdjusting(true)}
              onAdjustEnd={() => setIsAdjusting(false)}
              onChange={(v) => onChange({ bladeHeightScale: v })}
            />
            <SliderRow
              label="Blade Thickness"
              valueText={`${config.bladeThickness.toFixed(2)}x`}
              value={config.bladeThickness}
              min={0.6}
              max={1.7}
              step={0.05}
              onAdjustStart={() => setIsAdjusting(true)}
              onAdjustEnd={() => setIsAdjusting(false)}
              onChange={(v) => onChange({ bladeThickness: v })}
            />

            <div className="pt-2 border-t border-[var(--ui-drawer-border)] space-y-4">
              <SliderRow
                label="Wind Speed"
                valueText={`${config.windSpeed.toFixed(2)}x`}
                value={config.windSpeed}
                min={0.2}
                max={2.6}
                step={0.1}
                onAdjustStart={() => setIsAdjusting(true)}
                onAdjustEnd={() => setIsAdjusting(false)}
                onChange={(v) => onChange({ windSpeed: v })}
              />
              <SliderRow
                label="Wind Gust Strength"
                valueText={`${config.windStrength.toFixed(2)}x`}
                value={config.windStrength}
                min={0.2}
                max={2.4}
                step={0.1}
                onAdjustStart={() => setIsAdjusting(true)}
                onAdjustEnd={() => setIsAdjusting(false)}
                onChange={(v) => onChange({ windStrength: v })}
              />
              <SliderRow
                label="Blade Spring Stiffness"
                valueText={`${config.springStiffness.toFixed(2)}x`}
                value={config.springStiffness}
                min={0.4}
                max={2.2}
                step={0.1}
                onAdjustStart={() => setIsAdjusting(true)}
                onAdjustEnd={() => setIsAdjusting(false)}
                onChange={(v) => onChange({ springStiffness: v })}
              />
            </div>

            <button
              type="button"
              onClick={onTriggerGust}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--ui-btn-bg)] hover:bg-[var(--ui-btn-hover)] text-[var(--ui-btn-fg)] font-semibold text-xs transition-colors min-h-[44px]"
            >
              Send Wind Gust Across Meadow
            </button>
          </>
        )}

        {tab === 'touch' && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ui-text-secondary)]">
                Touch & Drag Effect
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'part', label: 'Part & Bend' },
                    { id: 'ripple', label: 'Ripple Wave' },
                    { id: 'attract', label: 'Magnetic Sway' },
                    { id: 'gust', label: 'Wind Brush' },
                  ] as Array<{ id: TouchEffectMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChange({ touchMode: mode.id })}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors min-h-[44px] ${
                      config.touchMode === mode.id
                        ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent-border)] text-[var(--ui-accent)]'
                        : 'bg-[var(--ui-card-bg)] border-[var(--ui-card-border)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-pill-bg)]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Touch Influence Radius"
              valueText={`${config.touchRadius}px`}
              value={config.touchRadius}
              min={60}
              max={300}
              step={10}
              onAdjustStart={() => setIsAdjusting(true)}
              onAdjustEnd={() => setIsAdjusting(false)}
              onChange={(v) => onChange({ touchRadius: v })}
            />
            <SliderRow
              label="Touch Force"
              valueText={`${config.touchForce.toFixed(2)}x`}
              value={config.touchForce}
              min={0.3}
              max={2.5}
              step={0.05}
              onAdjustStart={() => setIsAdjusting(true)}
              onAdjustEnd={() => setIsAdjusting(false)}
              onChange={(v) => onChange({ touchForce: v })}
            />

            <div className="pt-2 border-t border-[var(--ui-drawer-border)] space-y-3">
              <div className="text-xs font-medium text-[var(--ui-text-secondary)]">
                Particle Animations
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'fireflies', label: 'Fireflies' },
                    { id: 'pollen', label: 'Pollen' },
                    { id: 'dew', label: 'Dew' },
                    { id: 'starlight', label: 'Starlight' },
                    { id: 'none', label: 'Off' },
                  ] as Array<{ id: ParticleType; label: string }>
                ).map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => onChange({ particleType: pt.id })}
                    className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors min-h-[40px] ${
                      config.particleType === pt.id
                        ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent-border)] text-[var(--ui-accent)]'
                        : 'bg-[var(--ui-card-bg)] border-[var(--ui-card-border)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-pill-bg)]'
                    }`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>

              {config.particleType !== 'none' && (
                <>
                  <SliderRow
                    label="Particle Density"
                    valueText={`${config.particleDensity}`}
                    value={config.particleDensity}
                    min={10}
                    max={140}
                    step={5}
                    onAdjustStart={() => setIsAdjusting(true)}
                    onAdjustEnd={() => setIsAdjusting(false)}
                    onChange={(v) => onChange({ particleDensity: v })}
                  />
                  <SliderRow
                    label="Particle Glow"
                    valueText={`${Math.round(config.particleGlow * 100)}%`}
                    value={config.particleGlow}
                    min={0.3}
                    max={1.8}
                    step={0.1}
                    onAdjustStart={() => setIsAdjusting(true)}
                    onAdjustEnd={() => setIsAdjusting(false)}
                    onChange={(v) => onChange({ particleGlow: v })}
                  />
                </>
              )}

              <ToggleRow
                label="Touch Burst Sparks"
                description="Emit glowing motes when tapping or swiping"
                checked={config.touchBurst}
                onToggle={(v) => onChange({ touchBurst: v })}
              />
              <ToggleRow
                label="Ripple Ring Glow"
                description="Luminous wavefront shimmer on tap"
                checked={config.touchRippleGlow}
                onToggle={(v) => onChange({ touchRippleGlow: v })}
              />
            </div>
          </>
        )}

        {tab === 'display' && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ui-text-secondary)]">
                Parallax Offset Mode
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--ui-pill-bg)]">
                {(
                  [
                    { id: 'interactive', label: 'Pointer / Page' },
                    { id: 'autodrift', label: 'Auto Drift' },
                    { id: 'locked', label: 'Centered' },
                  ] as Array<{ id: ParallaxMode; label: string }>
                ).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => onChange({ parallaxMode: pm.id })}
                    className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-medium transition-colors min-h-[40px] ${
                      config.parallaxMode === pm.id
                        ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] shadow-sm'
                        : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <ToggleRow
              label="Android Launcher Preview"
              description="Overlay clock, search bar, and 5-page dock"
              checked={config.showLauncherPreview}
              onToggle={(v) => onChange({ showLauncherPreview: v })}
            />

            <div className="pt-2 border-t border-[var(--ui-drawer-border)] space-y-2.5">
              <div className="text-xs font-medium text-[var(--ui-text-secondary)]">
                Quick Presets
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...CLASSIC_ICS_DEFAULTS,
                      timeMode: 'manual',
                      manualTime: 0.0,
                      skyPreset: 'auto',
                      particleType: 'fireflies',
                      particleDensity: 65,
                      palette: 'classic',
                    })
                  }
                  className="py-2.5 px-3 rounded-xl bg-[var(--ui-card-bg)] hover:bg-[var(--ui-pill-bg)] border border-[var(--ui-card-border)] text-xs font-medium text-left transition-colors min-h-[44px]"
                >
                  ICS Starry Night
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...CLASSIC_ICS_DEFAULTS,
                      timeMode: 'manual',
                      manualTime: 0.5,
                      skyPreset: 'auto',
                      particleType: 'pollen',
                      particleDensity: 55,
                      palette: 'classic',
                    })
                  }
                  className="py-2.5 px-3 rounded-xl bg-[var(--ui-card-bg)] hover:bg-[var(--ui-pill-bg)] border border-[var(--ui-card-border)] text-xs font-medium text-left transition-colors min-h-[44px]"
                >
                  Bright Noon Meadow
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...CLASSIC_ICS_DEFAULTS,
                      timeMode: 'manual',
                      manualTime: 0.26,
                      skyPreset: 'auto',
                      particleType: 'dew',
                      particleDensity: 50,
                      palette: 'emerald',
                    })
                  }
                  className="py-2.5 px-3 rounded-xl bg-[var(--ui-card-bg)] hover:bg-[var(--ui-pill-bg)] border border-[var(--ui-card-border)] text-xs font-medium text-left transition-colors min-h-[44px]"
                >
                  Sunrise Morning Dew
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...CLASSIC_ICS_DEFAULTS,
                      timeMode: 'manual',
                      manualTime: 0.77,
                      skyPreset: 'auto',
                      particleType: 'fireflies',
                      particleDensity: 75,
                      palette: 'golden',
                    })
                  }
                  className="py-2.5 px-3 rounded-xl bg-[var(--ui-card-bg)] hover:bg-[var(--ui-pill-bg)] border border-[var(--ui-card-border)] text-xs font-medium text-left transition-colors min-h-[44px]"
                >
                  Sunset Fireflies
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--ui-drawer-border)] space-y-2">
              {isNativeAndroid && (
                <>
                  <button
                    type="button"
                    onClick={onSetWallpaper}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--ui-btn-bg)] hover:bg-[var(--ui-btn-hover)] text-[var(--ui-btn-fg)] text-xs font-semibold transition-colors min-h-[44px]"
                  >
                    <Wallpaper className="w-4 h-4" />
                    <span>Set Wallpaper</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRequestKeepAlive}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--ui-card-bg)] hover:bg-[var(--ui-pill-bg)] border border-[var(--ui-card-border)] text-xs font-medium text-[var(--ui-text)] transition-colors min-h-[44px]"
                  >
                    <BatteryCharging className="w-4 h-4 text-[var(--ui-accent)]" />
                    <span>Allow Unrestricted Background Run</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onOpenAndroidCode}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--ui-card-bg)] hover:bg-[var(--ui-pill-bg)] border border-[var(--ui-card-border)] text-xs font-semibold text-[var(--ui-text)] transition-colors min-h-[44px]"
              >
                <Code2 className="w-4 h-4 text-[var(--ui-accent)]" />
                <span>View Modern Android 14+ Kotlin Code</span>
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
