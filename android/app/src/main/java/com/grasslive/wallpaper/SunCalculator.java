package com.grasslive.wallpaper;

import java.util.Calendar;
import java.util.TimeZone;

public final class SunCalculator {
    private static final double ZENITH_CIVIL = 96.0;

    public static final class SkyState {
        public final float[] top = new float[3];
        public final float[] mid = new float[3];
        public final float[] horizon = new float[3];
        public float brightness;
        public float starAlpha;
        public float twilightWarmth;
    }

    private static float[] hex(int rgb) {
        return new float[]{
            ((rgb >> 16) & 0xFF) / 255f,
            ((rgb >> 8) & 0xFF) / 255f,
            (rgb & 0xFF) / 255f
        };
    }

    // 25 hourly keyframes (00:00 .. 24:00) matching Sky_Time_Slider.html & skyColors.ts
    private static final float[][] SKY_TOP = {
        hex(0x020111), hex(0x03031a), hex(0x05051f), hex(0x0a0d2e),
        hex(0x1b1e3a), hex(0x2c3e6e), hex(0xffb56b), hex(0xffcc88),
        hex(0x87ceeb), hex(0x6ec6ff), hex(0x59b7ff), hex(0x4aaeff),
        hex(0x3fa9ff), hex(0x48b0ff), hex(0x55b8ff), hex(0x66c2ff),
        hex(0x7acbff), hex(0xffb46b), hex(0xff9966), hex(0xff7043),
        hex(0xff512f), hex(0x2c3e50), hex(0x16222a), hex(0x0f2027),
        hex(0x020111)
    };

    private static final float[][] SKY_BOTTOM = {
        hex(0x1b1f3b), hex(0x242a52), hex(0x2f3564), hex(0x3f4b78),
        hex(0x5f7fa6), hex(0x9db7d5), hex(0x6a82fb), hex(0xb7dcff),
        hex(0xe6f7ff), hex(0xf0fbff), hex(0xe0f4ff), hex(0xd9f0ff),
        hex(0xbde4ff), hex(0xd4f1ff), hex(0xe2f6ff), hex(0xf0fbff),
        hex(0xffffff), hex(0xffd699), hex(0xffcc70), hex(0x3a3a6a),
        hex(0x1b2735), hex(0x0f1724), hex(0x0b1320), hex(0x2c5364),
        hex(0x1b1f3b)
    };

    private static final float[] GRASS_BRIGHTNESS = {
        0.045f, 0.048f, 0.055f, 0.068f,
        0.105f, 0.215f, 0.430f, 0.670f,
        0.830f, 0.910f, 0.960f, 0.990f,
        1.000f, 0.965f, 0.920f, 0.860f,
        0.770f, 0.610f, 0.430f, 0.250f,
        0.135f, 0.082f, 0.058f, 0.050f,
        0.045f
    };

    private static final float[] STAR_ALPHA = {
        1.00f, 1.00f, 1.00f, 0.96f,
        0.78f, 0.42f, 0.08f, 0.00f,
        0.00f, 0.00f, 0.00f, 0.00f,
        0.00f, 0.00f, 0.00f, 0.00f,
        0.00f, 0.00f, 0.04f, 0.34f,
        0.72f, 0.92f, 0.98f, 1.00f,
        1.00f
    };

    private static final float[] TWILIGHT_WARMTH = {
        0.00f, 0.00f, 0.00f, 0.02f,
        0.12f, 0.45f, 0.92f, 0.55f,
        0.14f, 0.02f, 0.00f, 0.00f,
        0.00f, 0.00f, 0.02f, 0.06f,
        0.18f, 0.72f, 1.00f, 0.88f,
        0.56f, 0.12f, 0.00f, 0.00f,
        0.00f
    };

    private static double computeSolarEventHour(double latitude, double longitude, Calendar cal, boolean isSunrise) {
        int dayOfYear = cal.get(Calendar.DAY_OF_YEAR);
        double baseLonHour = longitude / 15.0;
        double offset = isSunrise ? 6.0 : 18.0;
        double longitudeHour = dayOfYear + (offset - baseLonHour) / 24.0;

        double meanAnomaly = 0.9856 * longitudeHour - 3.289;
        double meanRad = Math.toRadians(meanAnomaly);
        double trueLong = meanAnomaly + Math.sin(meanRad) * 1.916 + Math.sin(meanRad * 2.0) * 0.02 + 282.634;
        trueLong = ((trueLong % 360.0) + 360.0) % 360.0;

        double sinDecl = Math.sin(Math.toRadians(trueLong)) * 0.39782;
        double cosDecl = Math.cos(Math.asin(sinDecl));

        double latRad = Math.toRadians(latitude);
        double cosZenith = Math.cos(Math.toRadians(ZENITH_CIVIL));
        double cosLocalHour = (cosZenith - sinDecl * Math.sin(latRad)) / (cosDecl * Math.cos(latRad));

        if (cosLocalHour < -1.0 || cosLocalHour > 1.0) {
            return -1.0;
        }

        double localHour = Math.toDegrees(Math.acos(cosLocalHour));
        if (isSunrise) localHour = 360.0 - localHour;
        localHour /= 15.0;

        double tanL = Math.tan(Math.toRadians(trueLong));
        double rightAscension = Math.toDegrees(Math.atan(0.91764 * tanL));
        rightAscension = ((rightAscension % 360.0) + 360.0) % 360.0;
        double lQuad = Math.floor(trueLong / 90.0) * 90.0;
        double raQuad = Math.floor(rightAscension / 90.0) * 90.0;
        rightAscension = (rightAscension + (lQuad - raQuad)) / 15.0;

        double localMeanTime = localHour + rightAscension - longitudeHour * 0.06571 - 6.622;
        localMeanTime = ((localMeanTime % 24.0) + 24.0) % 24.0;

        double utcTime = localMeanTime - baseLonHour;
        TimeZone tz = cal.getTimeZone();
        double tzOffsetHours = tz.getOffset(cal.getTimeInMillis()) / 3600000.0;
        return (((utcTime + tzOffsetHours) % 24.0) + 24.0) % 24.0;
    }

    public static float[] computeBoundaries(Calendar cal) {
        TimeZone tz = cal.getTimeZone();
        double tzHours = tz.getOffset(cal.getTimeInMillis()) / 3600000.0;
        double approxLon = tzHours * 15.0;
        double sunrise = computeSolarEventHour(37.77, approxLon, cal, true);
        double sunset = computeSolarEventHour(37.77, approxLon, cal, false);

        float dawn = sunrise >= 0 ? (float) (sunrise / 24.0) : 0.25f;
        float dusk = sunset >= 0 ? (float) (sunset / 24.0) : 0.77f;
        if (!(dawn >= 0.08f && dawn <= 0.42f && dusk >= 0.58f && dusk <= 0.92f && dusk - dawn >= 0.22f)) {
            dawn = 0.25f;
            dusk = 0.77f;
        }
        float morning = Math.min(dawn + 1.0f / 12.0f, 0.47f);
        float afternoon = Math.max(dusk - 1.0f / 12.0f, 0.53f);
        return new float[]{dawn, morning, afternoon, dusk};
    }

    private static void lerpRgb(float[] out, float[] a, float[] b, float t) {
        out[0] = a[0] + (b[0] - a[0]) * t;
        out[1] = a[1] + (b[1] - a[1]) * t;
        out[2] = a[2] + (b[2] - a[2]) * t;
    }

    public static void computeSkyState(float dayFraction, float[] bounds, SkyState out) {
        float f = ((dayFraction % 1.0f) + 1.0f) % 1.0f;
        float hourPos = f * 24.0f;
        int currentHour = Math.min(23, (int) Math.floor(hourPos));
        float frac = hourPos - currentHour;

        lerpRgb(out.top, SKY_TOP[currentHour], SKY_TOP[currentHour + 1], frac);
        lerpRgb(out.horizon, SKY_BOTTOM[currentHour], SKY_BOTTOM[currentHour + 1], frac);
        lerpRgb(out.mid, out.horizon, out.top, 0.5f);

        out.brightness = GRASS_BRIGHTNESS[currentHour] + (GRASS_BRIGHTNESS[currentHour + 1] - GRASS_BRIGHTNESS[currentHour]) * frac;
        out.starAlpha = STAR_ALPHA[currentHour] + (STAR_ALPHA[currentHour + 1] - STAR_ALPHA[currentHour]) * frac;
        out.twilightWarmth = TWILIGHT_WARMTH[currentHour] + (TWILIGHT_WARMTH[currentHour + 1] - TWILIGHT_WARMTH[currentHour]) * frac;
    }

    public static void hsbToRgb(float h, float s, float b, float[] out) {
        float hue = ((h % 1.0f) + 1.0f) % 1.0f;
        float hf = hue * 6.0f;
        int ihf = ((int) Math.floor(hf)) % 6;
        float f = hf - (float) Math.floor(hf);
        float pv = b * (1.0f - s);
        float qv = b * (1.0f - s * f);
        float tv = b * (1.0f - s * (1.0f - f));
        switch (ihf) {
            case 0: out[0] = b; out[1] = tv; out[2] = pv; break;
            case 1: out[0] = qv; out[1] = b; out[2] = pv; break;
            case 2: out[0] = pv; out[1] = b; out[2] = tv; break;
            case 3: out[0] = pv; out[1] = qv; out[2] = b; break;
            case 4: out[0] = tv; out[1] = pv; out[2] = b; break;
            default: out[0] = b; out[1] = pv; out[2] = qv; break;
        }
    }
}
