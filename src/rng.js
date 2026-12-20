// Deterministic Seeded PRNG & 2D Procedural Noise for Infinite World Generation

export function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str ?? 'everwild');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fast deterministic integer hash for 2D/3D world coordinates
export function hash2D(x, y, seed = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function hash2DInt(x, y, seed = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

// Smooth 2D Value Noise in [0, 1]
export function valueNoise2D(x, y, seed = 0) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = smoothstep(xf);
  const v = smoothstep(yf);

  const n00 = hash2D(xi, yi, seed);
  const n10 = hash2D(xi + 1, yi, seed);
  const n01 = hash2D(xi, yi + 1, seed);
  const n11 = hash2D(xi + 1, yi + 1, seed);

  const nx0 = n00 + (n10 - n00) * u;
  const nx1 = n01 + (n11 - n01) * u;
  return nx0 + (nx1 - nx0) * v;
}

// Multi-octave Fractional Brownian Motion in [0, 1]
export function fbm2D(x, y, seed = 0, octaves = 4, lacunarity = 2.0, gain = 0.5) {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, y * freq, seed + i * 1013) * amp;
    maxAmp += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return sum / maxAmp;
}

// Helper class for readable seeded rolls
export class SeededRandom {
  constructor(seed) {
    this.seed = typeof seed === 'number' ? (seed >>> 0) : hashString(seed);
    this._next = mulberry32(this.seed);
  }
  float() {
    return this._next();
  }
  range(min, max) {
    return min + this._next() * (max - min);
  }
  int(min, max) {
    return Math.floor(min + this._next() * (max - min + 1));
  }
  chance(prob) {
    return this._next() < prob;
  }
  pick(arr) {
    return arr[Math.floor(this._next() * arr.length)];
  }
  weighted(items) {
    let total = 0;
    for (const it of items) total += it.weight ?? 1;
    let r = this._next() * total;
    for (const it of items) {
      r -= it.weight ?? 1;
      if (r <= 0) return it;
    }
    return items[items.length - 1];
  }
  shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this._next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}
