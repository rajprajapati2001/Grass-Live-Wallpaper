package com.grasslive.wallpaper;

public final class PerlinNoise {
    private static final int B = 0x100;
    private static final int BM = 0xff;
    private static final int N = 0x1000;

    private final int[] p = new int[B + B + 2];
    private final float[] g2 = new float[(B + B + 2) * 2];

    public PerlinNoise(long seed) {
        long s = seed & 0xFFFFFFFFL;
        for (int i = 0; i < B; i++) {
            p[i] = i;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            float gx = (s / 4294967296.0f) * 2.0f - 1.0f;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            float gy = (s / 4294967296.0f) * 2.0f - 1.0f;
            float len = (float) Math.hypot(gx, gy);
            if (len < 1e-6f) len = 1.0f;
            g2[i * 2] = gx / len;
            g2[i * 2 + 1] = gy / len;
        }

        for (int i = B - 1; i >= 0; i--) {
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            int j = (int) ((s / 4294967296.0f) * B);
            int tmp = p[i];
            p[i] = p[j];
            p[j] = tmp;
        }

        for (int i = 0; i < B + 2; i++) {
            p[B + i] = p[i];
            g2[(B + i) * 2] = g2[i * 2];
            g2[(B + i) * 2 + 1] = g2[i * 2 + 1];
        }
    }

    private static float sCurve(float t) {
        return t * t * (3.0f - 2.0f * t);
    }

    private static float mix(float a, float b, float t) {
        return a + (b - a) * t;
    }

    public float noise2(float x, float y) {
        float tx = x + N;
        int bx0 = ((int) tx) & BM;
        int bx1 = (bx0 + 1) & BM;
        float rx0 = tx - (int) tx;
        float rx1 = rx0 - 1.0f;

        float ty = y + N;
        int by0 = ((int) ty) & BM;
        int by1 = (by0 + 1) & BM;
        float ry0 = ty - (int) ty;
        float ry1 = ry0 - 1.0f;

        int i = p[bx0];
        int j = p[bx1];

        int b00 = p[i + by0] * 2;
        int b10 = p[j + by0] * 2;
        int b01 = p[i + by1] * 2;
        int b11 = p[j + by1] * 2;

        float sx = sCurve(rx0);
        float sy = sCurve(ry0);

        float u00 = rx0 * g2[b00] + ry0 * g2[b00 + 1];
        float v10 = rx1 * g2[b10] + ry0 * g2[b10 + 1];
        float a = mix(u00, v10, sx);

        float u01 = rx0 * g2[b01] + ry1 * g2[b01 + 1];
        float v11 = rx1 * g2[b11] + ry1 * g2[b11 + 1];
        float b = mix(u01, v11, sx);

        return 1.5f * mix(a, b, sy);
    }

    public float turbulence2(float x, float y, float octaves) {
        float t = 0.0f;
        for (float f = 1.0f; f <= octaves; f *= 2.0f) {
            t += Math.abs(noise2(f * x, f * y)) / f;
        }
        return t;
    }
}
