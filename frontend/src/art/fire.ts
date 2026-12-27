import type { Rarity } from '../../../shared/api';
import {
  at,
  cached,
  clamp,
  ell,
  hash,
  hex,
  Layer,
  noise,
  outline,
  ramp,
  rect,
  stamp,
  type Color,
} from './draw';
import { DARK, FIRE, INK, SMOKE } from './palette';
import type { Spark } from './view';

/** The flames are held for a few frames at a time, like a hand-drawn loop. */
const FLAME_FPS = 8;
const held = (t: number) => Math.floor(t * FLAME_FPS) / FLAME_FPS;

/** How bright the fire is right now, 0 to 1. */
export const flicker = (t: number) => noise(held(t) * 1.7, 5);

/** What a burning log does to the fire. Colors are hottest first, like FIRE. */
const FLARES: Record<Rarity, { leap: number; colors: Color[] }> = {
  common: { leap: 0.16, colors: FIRE },
  uncommon: { leap: 0.24, colors: FIRE },
  rare: { leap: 0.34, colors: ramp('#fffbe0', '#ffe96b', '#f5b82a', '#b8720f') },
  epic: { leap: 0.46, colors: ramp('#fbeaff', '#cf9dff', '#9a5cea', '#6430b4') },
  legendary: { leap: 0.6, colors: ramp('#f0ffff', '#8cecff', '#35b7d8', '#1b7296') },
};

interface Tongue {
  /** Where it stands, from -1 (left) to 1. */
  x: number;
  high: number;
  wide: number;
}
const TONGUES: Tongue[] = [
  { x: 0, high: 1, wide: 0.62 },
  { x: -0.52, high: 0.6, wide: 0.42 },
  { x: 0.54, high: 0.7, wide: 0.4 },
];
/** The same flame drawn smaller and hotter inside itself, biggest first. */
const SIZES = [1, 0.76, 0.52, 0.27];

function drawFlames(d: Layer, t: number, high: number, wide: number, colors: Color[]) {
  const tongues = TONGUES.map((tongue, i) => ({
    ...tongue,
    high: high * tongue.high * (0.76 + 0.48 * noise(t * 2.6, i * 9 + 3)),
  }));
  const inside = (x: number, up: number) =>
    tongues.some((tongue, i) => {
      const k = up / tongue.high;
      if (k >= 1) return false;
      // Fat at the bottom, pointed at the top, and bending more the higher it gets.
      const half = wide * tongue.wide * (k < 0.2 ? 0.8 + k : (1.25 - k * 1.25) ** 0.85);
      const middle = tongue.x * wide * (1 - k * 0.3) + Math.sin(k * 4 - t * 5 + i * 2) * k * 3.4;
      return Math.abs(x - middle) <= half;
    });
  SIZES.forEach((size, n) => {
    for (let up = 0; up < high * 1.25 * size; up++)
      for (let x = -Math.ceil(wide * 1.2 * size); x <= wide * 1.2 * size; x++)
        if (inside(x / size, up / size)) d.set(x, -1 - up, colors[3 - n]);
  });
  // Bits that come loose from the tips
  for (let i = 0; i < 3; i++) {
    const beat = t * 1.2 + i / 3;
    const age = beat % 1;
    if (age > 0.6 || high < 14) continue;
    const x = (hash(i, Math.floor(beat)) - 0.5) * wide * 1.1;
    rect(d, x, -high * (0.8 + age * 0.5), 2, age < 0.3 ? 3 : 2, colors[age < 0.3 ? 1 : 2]);
  }
}

const STONES = ramp('#5a5870', '#87869a', '#b3b0b8');
const WOOD = ramp('#432820', '#6e4530', '#86583c', '#d9a873');
/** The hearth in two halves, so the flames can stand between them. */
const hearth = cached((half) => {
  const front = half === 'front';
  const d = new Layer(52, 30, 26, 18);
  if (!front) {
    ell(d, 0, 0, 16, 5, hex('#2a1a1c'));
    for (const side of [-1, 1]) {
      const log = new Layer(52, 30, 26, 18);
      for (let k = -10; k <= 10; k++) {
        const y = Math.round(k * -0.3);
        rect(log, side * k, y - 2, 1, 5, WOOD[1]);
        log.set(side * k, y - 2, WOOD[2]);
        log.set(side * k, y + 2, WOOD[0]);
      }
      rect(log, side * -11, 1, 2, 5, WOOD[3]);
      outline(log, INK);
      stamp(d, log, side * -2, -2);
    }
  }
  const stones = new Layer(52, 30, 26, 18);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    if (Math.sin(a) > -0.15 !== front) continue;
    const x = Math.round(Math.cos(a) * 19);
    const y = Math.round(Math.sin(a) * 6.5) + 1;
    ell(stones, x, y, 3.2, 2.2, STONES[1]);
    rect(stones, x - 2, y - 2, 4, 1, STONES[2]);
    rect(stones, x - 2, y + 2, 5, 1, STONES[0]);
  }
  outline(stones, INK);
  stamp(d, stones, 0, 0);
  return d;
});

/** A few embers that stay lit in the ashes, and breathe. */
function drawEmbers(d: Layer, t: number) {
  for (let i = 0; i < 9; i++) {
    const glow = Math.sin(t * 1.6 + i * 2.3);
    if (glow > -0.4) d.set(-8 + i * 2, 1 - (i % 3), FIRE[glow > 0.4 ? 1 : 3]);
  }
}
/** Small square puffs. A dying fire smokes the most. */
function drawSmoke(d: Layer, t: number, fire: number, high: number) {
  const puffs = fire < 0.3 ? 5 : 2;
  for (let i = 0; i < puffs; i++) {
    const age = (t * 0.32 + i / puffs) % 1;
    const size = age < 0.25 ? 2 : age < 0.7 ? 3 : 2;
    const x = Math.sin(age * 5 + i) * (2 + age * 5) + age * 6;
    rect(d, x, -high - 6 - age * 40, size, size, SMOKE[age < 0.45 ? 0 : 1]);
  }
}

export function drawFire(
  d: Layer,
  { t, fire, flare }: { t: number; fire: number; flare: { rarity: Rarity; left: number } | null },
) {
  t = held(t);
  fire = clamp(fire);
  const left = clamp(flare?.left ?? 0);
  const { leap, colors } = FLARES[flare?.rarity ?? 'common'];
  const dim = { tint: DARK, amount: 0.45 * (1 - Math.round(clamp(fire * 3) * 3) / 3) };
  const high = (8 + 36 * fire) * (1 + leap * left);
  drawSmoke(d, t, fire, fire > 0.02 ? high : 2);
  stamp(d, hearth('back'), 0, 0, dim);
  drawEmbers(d, t);
  if (fire > 0.02)
    drawFlames(d, t, high, (6 + 9 * fire) * (1 + leap * left * 0.3), left > 0.15 ? colors : FIRE);
  stamp(d, hearth('front'), 0, 0, dim);
}

export function drawSparks(d: Layer, sparks: Spark[]) {
  for (const { x, y, left, colors } of sparks) d.set(x, y, at(colors, 1 - left));
}
