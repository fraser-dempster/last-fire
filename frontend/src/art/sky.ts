import { cached, clamp, dither, hash, hex, Layer, mix, ramp, type Color } from './draw';
import type { Land } from './land';
import { HORIZON } from './layout';
import { SKY, WHITE } from './palette';

/** Flat bands of color, with a thin seam of dots where two meet. */
const SEAM = 0.22;
export function paintSky(land: Land) {
  const last = SKY.night.length - 1;
  for (let y = land.top; y < HORIZON + 12; y++)
    for (let x = land.left; x < land.right; x++) {
      const up = Math.max(0, HORIZON - 12 - y);
      land.set(
        x,
        y,
        SKY,
        last - Math.sqrt(up / 215) * last + 0.5 + (dither(x, y) - 0.5) * SEAM,
        true,
      );
    }
}

const FAINT = hex('#5f74a8');
const PALE = hex('#c3d3f2');
export function drawStars(d: Layer, land: Land, t: number, dawn: number) {
  if (dawn > 0.7) return;
  for (let i = 0; i < 150; i++) {
    const x = Math.floor((hash(i, 1) - 0.5) * 520);
    const y = HORIZON - 14 - Math.floor(hash(i, 2) ** 0.8 * 300);
    if (!land.isSky(x, y) || hash(i, 3) < dawn * 1.4) continue;
    const bright = hash(i, 4);
    const shine = Math.sin(t * (0.8 + bright * 2) + i * 2.4);
    if (shine < -0.86) continue;
    d.set(x, y, bright > 0.72 ? (shine > 0.7 ? WHITE : PALE) : FAINT);
    if (bright < 0.955) continue;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      d.blend(x + a, y + b, PALE, shine > 0.5 ? 0.6 : 0.25);
  }
}

const MOON = ramp('#b9c7bd', '#dfe3cd', '#fbf6df');
const GLOW = hex('#8fb4c4');
/** Seas on the moon, as x, y and size. */
const SEAS = [
  [-4, -3, 3.4],
  [-1, -5, 2.4],
  [4, 2, 2.6],
  [-3, 5, 2],
  [6, -4, 1.3],
];
/** Rings of light around the moon: how far out each one ends, and how strong it is. */
const RINGS = [
  [18, 0.2],
  [26, 0.12],
  [36, 0.06],
];
/** A full moon in three flat tones, inside flat rings of its own light. */
/** Every pixel of the moon and its rings, worked out once: where, its color, and how see-through. */
const MOON_PIXELS = (() => {
  const r = 11;
  const out = RINGS[RINGS.length - 1][0];
  const all: [x: number, y: number, color: Color, amount: number][] = [];
  for (let j = -out; j <= out; j++)
    for (let i = -out; i <= out; i++) {
      const far = Math.hypot(i, j);
      if (far > r + 0.3) {
        const ring = RINGS.find(([end]) => far + (dither(i, j) - 0.5) * 1.4 < end);
        if (ring) all.push([i, j, GLOW, ring[1]]);
        continue;
      }
      const sea = SEAS.some(([sx, sy, size]) => Math.hypot(i - sx, (j - sy) * 1.2) < size);
      const shade = Math.hypot(i + 3, j + 3) > r + 1;
      all.push([i, j, MOON[2 - (sea ? 1 : 0) - (shade ? 1 : 0)], 1]);
    }
  return all;
})();
export function drawMoon(d: Layer, land: Land, x: number, y: number) {
  for (const [i, j, color, amount] of MOON_PIXELS)
    if (land.isSky(x + i, y + j)) {
      if (amount === 1) d.set(x + i, y + j, color);
      else d.blend(x + i, y + j, color, amount);
    }
}

const SUN = ramp('#ffb25e', '#ffd76a', '#fff0a8', '#ffffff');
export function drawSun(d: Layer, land: Land, x: number, y: number) {
  for (let j = -19; j <= 19; j++)
    for (let i = -19; i <= 19; i++) {
      const r = Math.hypot(i, j);
      if (r > 19 || !land.isSky(x + i, y + j)) continue;
      d.set(x + i, y + j, SUN[r > 17 ? 0 : r > 14.5 ? 1 : r > 10 ? 2 : 3]);
    }
}

const NIGHT_CLOUD = ramp('#0f1d31', '#172b42', '#25425a', '#4f7186');
const DAWN_CLOUD = ramp('#a8729e', '#d18c9f', '#f6b69c', '#ffe9c0');
/** One heap of puffs. Each pixel holds its step in the colors above, plus one. */
export const cloud = cached((key) => {
  const c = Number(key);
  const half = 22 + Math.round(hash(c, 11) * 22);
  const d = new Layer(half * 2 + 3, 52, half + 1, 38);
  const count = 4 + Math.floor(half / 12);
  const peak = 0.3 + hash(c, 16) * 0.4;
  const puffs = Array.from({ length: count }, (_, i) => {
    const along = i / (count - 1);
    const tall = 1 - Math.abs(along - peak) / Math.max(peak, 1 - peak);
    const r = 4 + tall * half * 0.2 + hash(c, i + 20) * 4;
    // Kept inside the picture, or its side would be cut off in a straight line.
    const x = (along * 2 - 1) * (half - r);
    return { x, y: -r * 0.3 - tall * hash(c, i + 40) * 6 + hash(c, i + 60) * 4, r };
  });
  for (let y = -d.oy; y < d.h - d.oy; y++)
    for (let x = -d.ox; x < d.w - d.ox; x++) {
      let step = 0;
      for (const puff of puffs) {
        // Round on top, and only gently rounded underneath.
        const down = (y - puff.y) * (y > puff.y ? 1.7 : 1);
        if (Math.hypot(x - puff.x, down) > puff.r) continue;
        // Moonlight comes from above, so every puff is bright on top.
        const up = ((x - puff.x) * 0.3 - down) / puff.r;
        step = Math.max(step, 1 + clamp(Math.floor(1.1 + up * 1.7 + dither(x, y)), 0, 3));
      }
      if (step) d.set(x, y, step);
    }
  return d;
});
/** Far enough off the screen to hide the widest cloud, so they drift in whole. */
const OUTSIDE = 50;
/** The clouds are drawn over the vignette, so they get darker with the fire by themselves. */
export function drawClouds(
  d: Layer,
  land: Land,
  { t, fire, dawn }: { t: number; fire: number; dawn: number },
) {
  const dim = (0.7 - 0.4 * fire) * (1 - dawn);
  const colors = NIGHT_CLOUD.map((color, i) =>
    mix(mix(color, DAWN_CLOUD[i], dawn), SKY.night[0], dim),
  );
  const wide = land.w + OUTSIDE * 2;
  for (let c = 0; c < Math.max(3, Math.round(wide / 130)); c++) {
    const s = cloud(String(c));
    const start = (c * 0.38 + hash(c, 13) * 0.2) * wide;
    const x = Math.round(((start + t * (1.2 + hash(c, 14) * 1.6)) % wide) + land.left - OUTSIDE);
    const y = Math.round(HORIZON - 30 - (c % 5) * 31 - hash(c, 15) * 10);
    for (let j = 0; j < s.h; j++)
      for (let i = 0; i < s.w; i++) {
        const step = s.data[j * s.w + i];
        const px = x + i - s.ox;
        const py = y + j - s.oy;
        if (!step || !land.isSky(px, py)) continue;
        d.set(px, py, colors[step - 1]);
      }
  }
}

/** Seconds from one falling star to the next, and how long each one lasts. */
const STAR_EVERY = 8;
const STAR_FOR = 0.7;
/** A thin streak that thins out behind it and burns up at the end. */
export function drawFallingStar(d: Layer, land: Land, t: number) {
  const turn = Math.floor(t / STAR_EVERY);
  const age = (t - turn * STAR_EVERY - hash(turn, 7) * 5) / STAR_FOR;
  if (age < 0 || age > 1) return;
  const way = hash(turn, 8) < 0.5 ? -1 : 1;
  const slope = 0.35 + hash(turn, 9) * 0.35;
  const gone = (1 - (1 - age) ** 1.6) * 58;
  const x = Math.round((hash(turn, 5) - 0.5) * 70 - way * 29 + way * gone);
  const high = Math.max(0, d.oy + HORIZON - 80);
  const y = HORIZON - 58 - hash(turn, 6) * high + gone * slope;
  const long = Math.round(15 * Math.min(1, age * 4, (1 - age) * 3));
  for (let i = 0; i <= long; i++) {
    const back = i / (long + 1);
    if (back > 0.55 && i % 2) continue;
    const tx = x - way * i;
    const ty = y - i * slope;
    if (land.isSky(tx, ty)) d.set(tx, ty, i < 2 ? WHITE : back < 0.5 ? PALE : FAINT);
  }
}

const BIRD = hex('#4a3a5c');
export function drawBirds(d: Layer, t: number, age: number) {
  for (let i = 0; i < 6; i++) {
    const x = -130 + age * 15 + i * 13 - (i % 2) * 7;
    const y = HORIZON - 58 - Math.abs(i - 2) * 7 + Math.sin(t * 1.4 + i) * 2;
    const wing = Math.floor(t * 7 + i * 1.7) % 3;
    d.set(x, y, BIRD);
    for (const side of [-1, 1])
      for (let k = 1; k < 5; k++) d.set(x + side * k, y + [-0.7, 0, 0.5][wing] * k, BIRD);
  }
}
