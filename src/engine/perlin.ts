// Faithful TypeScript port of the 2D Perlin noise & 4-octave turbulencef2 from Grass-ICS (grass.rs)

const B = 0x100;
const BM = 0xff;
const N = 0x1000;

export class PerlinNoise {
  private readonly p = new Int32Array(B + B + 2);
  private readonly g2 = new Float32Array((B + B + 2) * 2);

  constructor(seed = 1337) {
    let s = seed >>> 0;
    const nextRand = (): number => {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    };

    for (let i = 0; i < B; i++) {
      this.p[i] = i;
      let gx = nextRand() * 2 - 1;
      let gy = nextRand() * 2 - 1;
      const len = Math.hypot(gx, gy) || 1;
      gx /= len;
      gy /= len;
      this.g2[i * 2] = gx;
      this.g2[i * 2 + 1] = gy;
    }

    for (let i = B - 1; i >= 0; i--) {
      const j = Math.floor(nextRand() * B);
      const tmp = this.p[i];
      this.p[i] = this.p[j];
      this.p[j] = tmp;
    }

    for (let i = 0; i < B + 2; i++) {
      this.p[B + i] = this.p[i];
      this.g2[(B + i) * 2] = this.g2[i * 2];
      this.g2[(B + i) * 2 + 1] = this.g2[i * 2 + 1];
    }
  }

  private static sCurve(t: number): number {
    return t * t * (3.0 - 2.0 * t);
  }

  private static mix(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  noise2(x: number, y: number): number {
    const tx = x + N;
    const bx0 = (tx | 0) & BM;
    const bx1 = (bx0 + 1) & BM;
    const rx0 = tx - (tx | 0);
    const rx1 = rx0 - 1.0;

    const ty = y + N;
    const by0 = (ty | 0) & BM;
    const by1 = (by0 + 1) & BM;
    const ry0 = ty - (ty | 0);
    const ry1 = ry0 - 1.0;

    const i = this.p[bx0];
    const j = this.p[bx1];

    const b00 = this.p[i + by0] * 2;
    const b10 = this.p[j + by0] * 2;
    const b01 = this.p[i + by1] * 2;
    const b11 = this.p[j + by1] * 2;

    const sx = PerlinNoise.sCurve(rx0);
    const sy = PerlinNoise.sCurve(ry0);

    const u00 = rx0 * this.g2[b00] + ry0 * this.g2[b00 + 1];
    const v10 = rx1 * this.g2[b10] + ry0 * this.g2[b10 + 1];
    const a = PerlinNoise.mix(u00, v10, sx);

    const u01 = rx0 * this.g2[b01] + ry1 * this.g2[b01 + 1];
    const v11 = rx1 * this.g2[b11] + ry1 * this.g2[b11 + 1];
    const b = PerlinNoise.mix(u01, v11, sx);

    return 1.5 * PerlinNoise.mix(a, b, sy);
  }

  turbulence2(x: number, y: number, octaves = 4): number {
    let t = 0.0;
    for (let f = 1.0; f <= octaves; f *= 2) {
      t += Math.abs(this.noise2(f * x, f * y)) / f;
    }
    return t;
  }
}
