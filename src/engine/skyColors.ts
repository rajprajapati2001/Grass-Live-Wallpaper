import type { GrassPaletteId, SkyPhaseState, SkyPreset } from '../types/wallpaper';

export interface SkyGradientStops {
  top: [number, number, number];
  mid: [number, number, number];
  horizon: [number, number, number];
}

export interface AdaptiveUiTheme {
  isLightSky: boolean;
  clockColor: string;
  clockSubColor: string;
  clockShadow: string;
  headerBg: string;
  headerBorder: string;
  headerText: string;
  headerMuted: string;
  pillBg: string;
  pillActiveBg: string;
  pillActiveText: string;
  buttonBg: string;
  buttonHoverBg: string;
  buttonText: string;
  drawerBg: string;
  drawerSheerBg: string;
  drawerDesktopBg: string;
  drawerBorder: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentColor: string;
  accentHoverColor: string;
  accentSoftBg: string;
  accentBorder: string;
  accentFg: string;
  sliderTrack: string;
  sliderThumbBorder: string;
  scrollThumb: string;
  hintBg: string;
  hintBorder: string;
  hintText: string;
  labelShadow: string;
}

interface HourlySkyKey {
  top: [number, number, number];
  bottom: [number, number, number];
  lightText: boolean; // true => dark slate text (#1e293b) as in Sky_Time_Slider.html
  grassBrightness: number;
  starAlpha: number;
  twilightWarmth: number;
}

function hexToNormRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

// 25 hourly keyframes (00:00 .. 24:00) analyzed from Sky_Time_Slider.html
// paired with smooth progressive grass darkening & sky-reactive twilight glow.
const HOURLY_SKY_TABLE: HourlySkyKey[] = [
  // 00:00
  { top: hexToNormRgb('#020111'), bottom: hexToNormRgb('#1b1f3b'), lightText: false, grassBrightness: 0.045, starAlpha: 1.0, twilightWarmth: 0.0 },
  // 01:00
  { top: hexToNormRgb('#03031a'), bottom: hexToNormRgb('#242a52'), lightText: false, grassBrightness: 0.048, starAlpha: 1.0, twilightWarmth: 0.0 },
  // 02:00
  { top: hexToNormRgb('#05051f'), bottom: hexToNormRgb('#2f3564'), lightText: false, grassBrightness: 0.055, starAlpha: 1.0, twilightWarmth: 0.0 },
  // 03:00
  { top: hexToNormRgb('#0a0d2e'), bottom: hexToNormRgb('#3f4b78'), lightText: false, grassBrightness: 0.068, starAlpha: 0.96, twilightWarmth: 0.02 },
  // 04:00
  { top: hexToNormRgb('#1b1e3a'), bottom: hexToNormRgb('#5f7fa6'), lightText: false, grassBrightness: 0.105, starAlpha: 0.78, twilightWarmth: 0.12 },
  // 05:00
  { top: hexToNormRgb('#2c3e6e'), bottom: hexToNormRgb('#9db7d5'), lightText: false, grassBrightness: 0.215, starAlpha: 0.42, twilightWarmth: 0.45 },
  // 06:00
  { top: hexToNormRgb('#ffb56b'), bottom: hexToNormRgb('#6a82fb'), lightText: true, grassBrightness: 0.43, starAlpha: 0.08, twilightWarmth: 0.92 },
  // 07:00
  { top: hexToNormRgb('#ffcc88'), bottom: hexToNormRgb('#b7dcff'), lightText: true, grassBrightness: 0.67, starAlpha: 0.0, twilightWarmth: 0.55 },
  // 08:00
  { top: hexToNormRgb('#87ceeb'), bottom: hexToNormRgb('#e6f7ff'), lightText: true, grassBrightness: 0.83, starAlpha: 0.0, twilightWarmth: 0.14 },
  // 09:00
  { top: hexToNormRgb('#6ec6ff'), bottom: hexToNormRgb('#f0fbff'), lightText: true, grassBrightness: 0.91, starAlpha: 0.0, twilightWarmth: 0.02 },
  // 10:00
  { top: hexToNormRgb('#59b7ff'), bottom: hexToNormRgb('#e0f4ff'), lightText: true, grassBrightness: 0.96, starAlpha: 0.0, twilightWarmth: 0.0 },
  // 11:00
  { top: hexToNormRgb('#4aaeff'), bottom: hexToNormRgb('#d9f0ff'), lightText: true, grassBrightness: 0.99, starAlpha: 0.0, twilightWarmth: 0.0 },
  // 12:00
  { top: hexToNormRgb('#3fa9ff'), bottom: hexToNormRgb('#bde4ff'), lightText: true, grassBrightness: 1.0, starAlpha: 0.0, twilightWarmth: 0.0 },
  // 13:00
  { top: hexToNormRgb('#48b0ff'), bottom: hexToNormRgb('#d4f1ff'), lightText: true, grassBrightness: 0.965, starAlpha: 0.0, twilightWarmth: 0.0 },
  // 14:00
  { top: hexToNormRgb('#55b8ff'), bottom: hexToNormRgb('#e2f6ff'), lightText: true, grassBrightness: 0.92, starAlpha: 0.0, twilightWarmth: 0.02 },
  // 15:00
  { top: hexToNormRgb('#66c2ff'), bottom: hexToNormRgb('#f0fbff'), lightText: true, grassBrightness: 0.86, starAlpha: 0.0, twilightWarmth: 0.06 },
  // 16:00
  { top: hexToNormRgb('#7acbff'), bottom: hexToNormRgb('#ffffff'), lightText: true, grassBrightness: 0.77, starAlpha: 0.0, twilightWarmth: 0.18 },
  // 17:00
  { top: hexToNormRgb('#ffb46b'), bottom: hexToNormRgb('#ffd699'), lightText: true, grassBrightness: 0.61, starAlpha: 0.0, twilightWarmth: 0.72 },
  // 18:00
  { top: hexToNormRgb('#ff9966'), bottom: hexToNormRgb('#ffcc70'), lightText: false, grassBrightness: 0.43, starAlpha: 0.04, twilightWarmth: 1.0 },
  // 19:00
  { top: hexToNormRgb('#ff7043'), bottom: hexToNormRgb('#3a3a6a'), lightText: false, grassBrightness: 0.25, starAlpha: 0.34, twilightWarmth: 0.88 },
  // 20:00
  { top: hexToNormRgb('#ff512f'), bottom: hexToNormRgb('#1b2735'), lightText: false, grassBrightness: 0.135, starAlpha: 0.72, twilightWarmth: 0.56 },
  // 21:00
  { top: hexToNormRgb('#2c3e50'), bottom: hexToNormRgb('#0f1724'), lightText: false, grassBrightness: 0.082, starAlpha: 0.92, twilightWarmth: 0.12 },
  // 22:00
  { top: hexToNormRgb('#16222a'), bottom: hexToNormRgb('#0b1320'), lightText: false, grassBrightness: 0.058, starAlpha: 0.98, twilightWarmth: 0.0 },
  // 23:00
  { top: hexToNormRgb('#0f2027'), bottom: hexToNormRgb('#2c5364'), lightText: false, grassBrightness: 0.05, starAlpha: 1.0, twilightWarmth: 0.0 },
  // 24:00 (midnight wrap)
  { top: hexToNormRgb('#020111'), bottom: hexToNormRgb('#1b1f3b'), lightText: false, grassBrightness: 0.045, starAlpha: 1.0, twilightWarmth: 0.0 },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function normf(start: number, stop: number, value: number): number {
  if (stop === start) return 0;
  return Math.max(0, Math.min(1, (value - start) / (stop - start)));
}

export function presetToDayFraction(
  preset: SkyPreset,
  _boundaries?: { dawn: number; morning: number; afternoon: number; dusk: number }
): number | null {
  switch (preset) {
    case 'night':
      return 0.0; // 00:00 midnight
    case 'sunrise':
      return 6.25 / 24.0; // 06:15 warm peach sunrise
    case 'day':
      return 12.0 / 24.0; // 12:00 crisp midday sky
    case 'sunset':
      return 18.5 / 24.0; // 18:30 warm coral/twilight sunset
    default:
      return null;
  }
}

export function computeSkyState(
  now: number,
  boundaries: { dawn: number; morning: number; afternoon: number; dusk: number }
): { sky: SkyGradientStops; phase: SkyPhaseState } {
  const { dawn, morning, afternoon, dusk } = boundaries;
  const f = ((now % 1) + 1) % 1;

  const hourPos = f * 24.0;
  const currentHour = Math.min(23, Math.floor(hourPos));
  const fraction = hourPos - currentHour;

  const current = HOURLY_SKY_TABLE[currentHour];
  const next = HOURLY_SKY_TABLE[currentHour + 1];

  const top = lerpRgb(current.top, next.top, fraction);
  const horizon = lerpRgb(current.bottom, next.bottom, fraction);
  const mid = lerpRgb(horizon, top, 0.5);

  const brightness = lerp(current.grassBrightness, next.grassBrightness, fraction);
  const starAlpha = lerp(current.starAlpha, next.starAlpha, fraction);
  const twilightWarmth = lerp(current.twilightWarmth, next.twilightWarmth, fraction);

  // Perceived sky luminance in upper-mid sky to guarantee crisp text contrast
  const skyLum =
    0.2126 * lerp(top[0], horizon[0], 0.45) +
    0.7152 * lerp(top[1], horizon[1], 0.45) +
    0.0722 * lerp(top[2], horizon[2], 0.45);
  const htmlLightFlag = fraction < 0.5 ? current.lightText : next.lightText;
  const isLightSky = htmlLightFlag && skyLum > 0.46;

  let phaseName: SkyPhaseState['phaseName'] = 'Night';
  if (hourPos >= 5.0 && hourPos < 8.0) {
    phaseName = 'Sunrise';
  } else if (hourPos >= 8.0 && hourPos < 17.0) {
    phaseName = 'Day';
  } else if (hourPos >= 17.0 && hourPos < 21.0) {
    phaseName = 'Sunset';
  }

  return {
    sky: { top, mid, horizon },
    phase: {
      phaseName,
      dayFraction: f,
      brightness,
      starAlpha,
      twilightWarmth,
      isLightSky,
      topRgb: [
        Math.round(top[0] * 255),
        Math.round(top[1] * 255),
        Math.round(top[2] * 255),
      ],
      horizonRgb: [
        Math.round(horizon[0] * 255),
        Math.round(horizon[1] * 255),
        Math.round(horizon[2] * 255),
      ],
      dawn,
      morning,
      afternoon,
      dusk,
    },
  };
}

function rgbStr(rgb: [number, number, number], alpha = 1): string {
  const r = Math.round(Math.max(0, Math.min(255, rgb[0])));
  const g = Math.round(Math.max(0, Math.min(255, rgb[1])));
  const b = Math.round(Math.max(0, Math.min(255, rgb[2])));
  return alpha >= 0.999 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

function mix255(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function computeAdaptiveUiTheme(phase: SkyPhaseState | null): AdaptiveUiTheme {
  const top: [number, number, number] = phase ? phase.topRgb : [2, 1, 17];
  const horizon: [number, number, number] = phase ? phase.horizonRgb : [27, 31, 59];
  const isLight = phase?.isLightSky ?? false;
  const warmth = phase?.twilightWarmth ?? 0;
  const f = phase?.dayFraction ?? 0;

  // Smooth accent color across Night (luminous lime) -> Sunrise (warm amber) -> Day (sky cerulean) -> Sunset (coral orange)
  const nightAccent: [number, number, number] = [163, 230, 53]; // #a3e635
  const sunriseAccent: [number, number, number] = [251, 191, 36]; // #fbbf24
  const dayAccent: [number, number, number] = [14, 165, 233]; // #0ea5e9
  const sunsetAccent: [number, number, number] = [251, 146, 60]; // #fb923c

  const hour = f * 24;
  let accentRgb: [number, number, number];
  if (hour < 4.5) {
    accentRgb = nightAccent;
  } else if (hour < 6.5) {
    accentRgb = mix255(nightAccent, sunriseAccent, normf(4.5, 6.5, hour));
  } else if (hour < 8.5) {
    accentRgb = mix255(sunriseAccent, dayAccent, normf(6.5, 8.5, hour));
  } else if (hour < 16.2) {
    accentRgb = dayAccent;
  } else if (hour < 18.2) {
    accentRgb = mix255(dayAccent, sunsetAccent, normf(16.2, 18.2, hour));
  } else if (hour < 21.2) {
    accentRgb = mix255(sunsetAccent, nightAccent, normf(18.2, 21.2, hour));
  } else {
    accentRgb = nightAccent;
  }

  // Slightly deeper accent in daytime light glass so button text stays high-contrast
  const deepDayAccent: [number, number, number] = [2, 132, 199]; // #0284c7
  const buttonRgb = isLight ? mix255(accentRgb, deepDayAccent, 0.72) : accentRgb;
  const accentHoverRgb = mix255(buttonRgb, [255, 255, 255], isLight ? 0.14 : 0.24);
  const buttonLum = (0.2126 * buttonRgb[0] + 0.7152 * buttonRgb[1] + 0.0722 * buttonRgb[2]) / 255;
  const buttonText = buttonLum > 0.52 ? '#0f172a' : '#ffffff';

  // Tinted glass surfaces anchored to the current sky top & horizon
  const darkTintBase = mix255([6, 12, 28], mix255(top, horizon, 0.35), 0.34);
  const warmDuskOverlay: [number, number, number] = [34, 18, 36];
  const darkGlassRgb = mix255(darkTintBase, warmDuskOverlay, warmth * 0.45);
  const lightGlassRgb = mix255([248, 252, 255], horizon, 0.38);

  if (isLight) {
    return {
      isLightSky: true,
      clockColor: '#1e293b',
      clockSubColor: 'rgba(30, 41, 59, 0.78)',
      clockShadow: '0 2px 18px rgba(255, 255, 255, 0.55)',
      headerBg: rgbStr(lightGlassRgb, 0.74),
      headerBorder: 'rgba(15, 23, 42, 0.12)',
      headerText: '#0f172a',
      headerMuted: 'rgba(15, 23, 42, 0.68)',
      pillBg: 'rgba(15, 23, 42, 0.08)',
      pillActiveBg: 'rgba(255, 255, 255, 0.88)',
      pillActiveText: '#0f172a',
      buttonBg: rgbStr(buttonRgb, 1),
      buttonHoverBg: rgbStr(accentHoverRgb, 1),
      buttonText,
      drawerBg: rgbStr(lightGlassRgb, 0.74),
      drawerSheerBg: rgbStr(lightGlassRgb, 0.44),
      drawerDesktopBg: rgbStr(lightGlassRgb, 0.86),
      drawerBorder: 'rgba(15, 23, 42, 0.14)',
      cardBg: 'rgba(255, 255, 255, 0.55)',
      cardBorder: 'rgba(15, 23, 42, 0.10)',
      textPrimary: '#0f172a',
      textSecondary: 'rgba(15, 23, 42, 0.86)',
      textMuted: 'rgba(15, 23, 42, 0.64)',
      accentColor: rgbStr(buttonRgb, 1),
      accentHoverColor: rgbStr(accentHoverRgb, 1),
      accentSoftBg: rgbStr(buttonRgb, 0.16),
      accentBorder: rgbStr(buttonRgb, 0.68),
      accentFg: buttonText,
      sliderTrack: 'rgba(15, 23, 42, 0.18)',
      sliderThumbBorder: '#ffffff',
      scrollThumb: 'rgba(15, 23, 42, 0.18)',
      hintBg: rgbStr(lightGlassRgb, 0.76),
      hintBorder: 'rgba(15, 23, 42, 0.12)',
      hintText: '#1e293b',
      labelShadow: '0 1px 2px rgba(255, 255, 255, 0.65)',
    };
  }

  return {
    isLightSky: false,
    clockColor: '#ffffff',
    clockSubColor: 'rgba(255, 255, 255, 0.86)',
    clockShadow: '0 2px 20px rgba(0, 0, 0, 0.45)',
    headerBg: rgbStr(darkGlassRgb, 0.58),
    headerBorder: 'rgba(255, 255, 255, 0.13)',
    headerText: '#ffffff',
    headerMuted: 'rgba(255, 255, 255, 0.72)',
    pillBg: 'rgba(255, 255, 255, 0.09)',
    pillActiveBg: 'rgba(255, 255, 255, 0.22)',
    pillActiveText: '#ffffff',
    buttonBg: rgbStr(buttonRgb, 1),
    buttonHoverBg: rgbStr(accentHoverRgb, 1),
    buttonText,
    drawerBg: rgbStr(darkGlassRgb, 0.48),
    drawerSheerBg: rgbStr(darkGlassRgb, 0.20),
    drawerDesktopBg: rgbStr(darkGlassRgb, 0.82),
    drawerBorder: 'rgba(255, 255, 255, 0.15)',
    cardBg: 'rgba(255, 255, 255, 0.07)',
    cardBorder: 'rgba(255, 255, 255, 0.12)',
    textPrimary: '#ffffff',
    textSecondary: 'rgba(255, 255, 255, 0.88)',
    textMuted: 'rgba(255, 255, 255, 0.62)',
    accentColor: rgbStr(accentRgb, 1),
    accentHoverColor: rgbStr(accentHoverRgb, 1),
    accentSoftBg: rgbStr(accentRgb, 0.2),
    accentBorder: rgbStr(accentRgb, 0.75),
    accentFg: buttonText,
    sliderTrack: 'rgba(255, 255, 255, 0.18)',
    sliderThumbBorder: '#0f172a',
    scrollThumb: 'rgba(255, 255, 255, 0.18)',
    hintBg: rgbStr(darkGlassRgb, 0.62),
    hintBorder: 'rgba(255, 255, 255, 0.14)',
    hintText: 'rgba(255, 255, 255, 0.88)',
    labelShadow: '0 1px 2px rgba(0, 0, 0, 0.85)',
  };
}

export interface PaletteSpec {
  id: GrassPaletteId;
  label: string;
  hueBase: number;
  hueRange: number;
  satMin: number;
  satRange: number;
  brightMin: number;
  brightRange: number;
  nightMinBrightness: number;
  swatch: string;
}

export const GRASS_PALETTES: Record<GrassPaletteId, PaletteSpec> = {
  classic: {
    id: 'classic',
    label: 'Classic ICS',
    hueBase: 0.20,
    hueRange: 0.028,
    satMin: 0.78,
    satRange: 0.22,
    brightMin: 0.36,
    brightRange: 0.64,
    nightMinBrightness: 0.035,
    swatch: '#9ae61a',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald Dew',
    hueBase: 0.29,
    hueRange: 0.045,
    satMin: 0.68,
    satRange: 0.28,
    brightMin: 0.32,
    brightRange: 0.62,
    nightMinBrightness: 0.048,
    swatch: '#22c55e',
  },
  golden: {
    id: 'golden',
    label: 'Golden Meadow',
    hueBase: 0.125,
    hueRange: 0.055,
    satMin: 0.72,
    satRange: 0.24,
    brightMin: 0.42,
    brightRange: 0.58,
    nightMinBrightness: 0.042,
    swatch: '#eab308',
  },
  moonlit: {
    id: 'moonlit',
    label: 'Moonlit Teal',
    hueBase: 0.46,
    hueRange: 0.05,
    satMin: 0.55,
    satRange: 0.3,
    brightMin: 0.28,
    brightRange: 0.65,
    nightMinBrightness: 0.075,
    swatch: '#2dd4bf',
  },
};

export function hsbToRgb(h: number, s: number, b: number): [number, number, number] {
  const hue = ((h % 1) + 1) % 1;
  const hf = hue * 6.0;
  const ihf = Math.floor(hf) % 6;
  const f = hf - Math.floor(hf);
  const pv = b * (1.0 - s);
  const qv = b * (1.0 - s * f);
  const tv = b * (1.0 - s * (1.0 - f));

  switch (ihf) {
    case 0:
      return [b, tv, pv];
    case 1:
      return [qv, b, pv];
    case 2:
      return [pv, b, tv];
    case 3:
      return [pv, qv, b];
    case 4:
      return [tv, pv, b];
    default:
      return [b, pv, qv];
  }
}
