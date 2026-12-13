export type TimeMode = 'realtime' | 'cycle' | 'manual';

export type SkyPreset = 'auto' | 'night' | 'sunrise' | 'day' | 'sunset';

export type TouchEffectMode = 'part' | 'ripple' | 'attract' | 'gust';

export type ParticleType = 'fireflies' | 'pollen' | 'dew' | 'starlight' | 'none';

export type GrassPaletteId = 'classic' | 'emerald' | 'golden' | 'moonlit';

export type ParallaxMode = 'interactive' | 'autodrift' | 'locked';

export interface WallpaperConfig {
  timeMode: TimeMode;
  /** Normalized day fraction in [0, 1), where 0.5 is 12:00 noon */
  manualTime: number;
  cycleDurationSec: number;
  skyPreset: SkyPreset;
  hasCustomLocation: boolean;
  latitude: number;
  longitude: number;

  // Grass & Wind
  bladeCount: number;
  bladeHeightScale: number;
  bladeThickness: number;
  windSpeed: number;
  windStrength: number;
  springStiffness: number;
  palette: GrassPaletteId;
  starTwinkle: boolean;

  // Touch Effects
  touchMode: TouchEffectMode;
  touchRadius: number;
  touchForce: number;
  touchBurst: boolean;
  touchRippleGlow: boolean;

  // Particles
  particleType: ParticleType;
  particleDensity: number;
  particleGlow: number;

  // Display & Parallax
  parallaxMode: ParallaxMode;
  showLauncherPreview: boolean;
  showWallpaperClock: boolean;
  use24HourClock: boolean;
}

export const CLASSIC_ICS_DEFAULTS: WallpaperConfig = {
  timeMode: 'realtime',
  manualTime: 0.72,
  cycleDurationSec: 45,
  skyPreset: 'auto',
  hasCustomLocation: false,
  latitude: 37.7749,
  longitude: 0,

  bladeCount: 340,
  bladeHeightScale: 1.0,
  bladeThickness: 1.0,
  windSpeed: 1.0,
  windStrength: 1.0,
  springStiffness: 1.0,
  palette: 'classic',
  starTwinkle: true,

  touchMode: 'part',
  touchRadius: 150,
  touchForce: 1.25,
  touchBurst: true,
  touchRippleGlow: false,

  particleType: 'fireflies',
  particleDensity: 48,
  particleGlow: 1.0,

  parallaxMode: 'interactive',
  showLauncherPreview: false,
  showWallpaperClock: true,
  use24HourClock: false,
};

export interface SkyPhaseState {
  phaseName: 'Night' | 'Sunrise' | 'Day' | 'Sunset';
  dayFraction: number;
  brightness: number;
  starAlpha: number;
  twilightWarmth: number;
  isLightSky: boolean;
  topRgb: [number, number, number];
  horizonRgb: [number, number, number];
  dawn: number;
  morning: number;
  afternoon: number;
  dusk: number;
}
