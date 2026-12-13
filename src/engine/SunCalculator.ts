// Port of SunCalculator.java from Android Grass-ICS live wallpaper

const ZENITH_CIVIL = 96.0;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

function computeSolarEventHour(
  latitude: number,
  longitude: number,
  date: Date,
  isSunrise: boolean,
  zenith = ZENITH_CIVIL
): number | null {
  const dayOfYear = getDayOfYear(date);
  const baseLonHour = longitude / 15.0;
  const offset = isSunrise ? 6 : 18;
  const longitudeHour = dayOfYear + (offset - baseLonHour) / 24.0;

  const meanAnomaly = 0.9856 * longitudeHour - 3.289;
  const meanRad = meanAnomaly * DEG_TO_RAD;
  let trueLong =
    meanAnomaly +
    Math.sin(meanRad) * 1.916 +
    Math.sin(meanRad * 2.0) * 0.02 +
    282.634;
  trueLong = ((trueLong % 360) + 360) % 360;

  const sinDecl = Math.sin(trueLong * DEG_TO_RAD) * 0.39782;
  const cosDecl = Math.cos(Math.asin(sinDecl));

  const latRad = latitude * DEG_TO_RAD;
  const cosZenith = Math.cos(zenith * DEG_TO_RAD);
  const cosLocalHour =
    (cosZenith - sinDecl * Math.sin(latRad)) / (cosDecl * Math.cos(latRad));

  if (cosLocalHour < -1.0 || cosLocalHour > 1.0) {
    return null;
  }

  let localHour = Math.acos(cosLocalHour) * RAD_TO_DEG;
  if (isSunrise) {
    localHour = 360.0 - localHour;
  }
  localHour /= 15.0;

  const tanL = Math.tan(trueLong * DEG_TO_RAD);
  let rightAscension = Math.atan(0.91764 * tanL) * RAD_TO_DEG;
  rightAscension = ((rightAscension % 360) + 360) % 360;
  const lQuadrant = Math.floor(trueLong / 90.0) * 90.0;
  const raQuadrant = Math.floor(rightAscension / 90.0) * 90.0;
  rightAscension = (rightAscension + (lQuadrant - raQuadrant)) / 15.0;

  let localMeanTime =
    localHour + rightAscension - longitudeHour * 0.06571 - 6.622;
  localMeanTime = ((localMeanTime % 24) + 24) % 24;

  const utcTime = localMeanTime - baseLonHour;
  const tzOffsetHours = -date.getTimezoneOffset() / 60;
  return (((utcTime + tzOffsetHours) % 24) + 24) % 24;
}

export function computeSolarBoundaries(
  latitude: number,
  longitude: number,
  date = new Date(),
  hasCustomLocation = false
): { dawn: number; morning: number; afternoon: number; dusk: number } {
  // When user hasn't synced GPS coordinates, align longitude to their browser timezone meridian
  // so sunrise/sunset always occur in local daytime (~06:00 and ~18:30) instead of a mismatched timezone!
  const tzOffsetHours = -date.getTimezoneOffset() / 60;
  const effectiveLon = hasCustomLocation ? longitude : tzOffsetHours * 15.0;
  const effectiveLat = hasCustomLocation ? latitude : 37.77;

  const sunriseHour = computeSolarEventHour(effectiveLat, effectiveLon, date, true);
  const sunsetHour = computeSolarEventHour(effectiveLat, effectiveLon, date, false);

  let dawn = sunriseHour !== null ? sunriseHour / 24.0 : 0.25;
  let dusk = sunsetHour !== null ? sunsetHour / 24.0 : 0.77;

  // Guard against inverted or extreme polar bounds so dawn < morning < afternoon < dusk always holds
  if (!(dawn >= 0.08 && dawn <= 0.42 && dusk >= 0.58 && dusk <= 0.92 && dusk - dawn >= 0.22)) {
    dawn = 0.25; // 06:00
    dusk = 0.77; // 18:29
  }

  const morning = Math.min(dawn + 1.0 / 12.0, 0.47); // ~2h sunrise transition
  const afternoon = Math.max(dusk - 1.0 / 12.0, 0.53); // ~2h sunset transition

  return { dawn, morning, afternoon, dusk };
}

export function formatDayFraction(fraction: number, use24Hour = true): string {
  const f = ((fraction % 1) + 1) % 1;
  const totalMinutes = Math.round(f * 1440) % 1440;
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (use24Hour) {
    return `${String(hours24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}
