import type { Rarity } from '../../../shared/api';
import {
  at,
  cached,
  clamp,
  ell,
  hash,
  hex,
  Layer,
  mix,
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

interface Log {
  /** Its near end, which sticks out towards us, and its far end. */
  near: [x: number, y: number];
  far: [x: number, y: number];
}
/** The one at the back first. They cross in the middle of the flames. */
const LOGS: Log[] = [
  { near: [14, 1], far: [-8, -5] },
  { near: [-14, 2], far: [9, -5] },
];
/** How high the middle of a log is at `x`. */
const middleOf = ({ near: [x0, y0], far: [x1, y1] }: Log, x: number) =>
  Math.round(y0 + (y1 - y0) * clamp((x - x0) / (x1 - x0)));

interface Tongue {
  /** Where it stands, from -1 (left) to 1. */
  x: number;
  high: number;
  wide: number;
}
const TONGUES: Tongue[] = [
  { x: 0, high: 1, wide: 0.6 },
  { x: -0.5, high: 0.62, wide: 0.44 },
  { x: 0.52, high: 0.72, wide: 0.42 },
];
/** Round puffs that rise along the tongues, so their edges billow. */
const PUFFS = 9;
/** The same flame drawn smaller and hotter inside itself, biggest first. */
const SIZES = [1, 0.76, 0.52, 0.28];

function drawFlames(d: Layer, t: number, high: number, wide: number, colors: Color[]) {
  const tongues = TONGUES.map((tongue, i) => ({
    ...tongue,
    high: high * tongue.high * (0.78 + 0.44 * noise(t * 2.6, i * 9 + 3)),
  }));
  const puffs = Array.from({ length: PUFFS }, (_, i) => {
    const beat = t * 0.9 + i / PUFFS;
    const turn = Math.floor(beat);
    const age = beat - turn;
    // Every other one goes left, or the whole fire would lean and wave like a ribbon.
    const side = (i % 2 ? 1 : -1) * (0.4 + hash(i, turn) * 0.6);
    return {
      x: side * wide * 0.62 * (1 - age * 0.75),
      up: wide * 0.4 + age * high * 0.92,
      r: wide * 0.42 * (1.12 - age) * (0.8 + 0.4 * hash(i, turn + 9)),
    };
  });
  const inside = (x: number, up: number) =>
    tongues.some((tongue, i) => {
      const k = up / tongue.high;
      if (k >= 1) return false;
      // Rounded in at the bottom, fullest a quarter of the way up, then in to a soft tip.
      const half =
        wide * tongue.wide * (k < 0.25 ? 0.74 + k * 1.2 : (1.07 - k ** 1.9 * 1.07) ** 0.95);
      const middle = tongue.x * wide * (1 - k * 0.3) + Math.sin(k * 4 - t * 5 + i * 2) * k * 2.6;
      return Math.abs(x - middle) <= half;
    }) || puffs.some((puff) => Math.hypot(x - puff.x, (up - puff.up) * 0.8) <= puff.r);
  SIZES.forEach((size, n) => {
    for (let up = 0; up < high * 1.25 * size; up++)
      for (let x = -Math.ceil(wide * 1.2 * size); x <= wide * 1.2 * size; x++)
        if (inside(x / size, up / size)) {
          const color = colors[SIZES.length - 1 - n];
          d.set(x, -5 - up, color);
          if (up) continue;
          // The same flames lap down over the front log, unevenly, and the hotter ones less far.
          const lap = Math.round(noise(x * 0.45 + 7, t * 1.8) * 5) - n;
          for (let y = -4; y <= middleOf(LOGS[1], x) - 2 + lap; y++) d.set(x, y, color);
        }
  });
  // Bits that come loose from the tips
  for (let i = 0; i < 3; i++) {
    const beat = t * 1.2 + i / 3;
    const age = beat % 1;
    if (age > 0.6 || high < 14) continue;
    const x = (hash(i, Math.floor(beat)) - 0.5) * wide * 1.1;
    ell(
      d,
      x,
      -high * (1 + age * 0.35),
      age < 0.3 ? 1 : 0.6,
      age < 0.3 ? 1.6 : 0.8,
      colors[age < 0.3 ? 2 : 3],
    );
  }
}

const STONES = ramp('#5a5870', '#87869a', '#b3b0b8');
const GLOW = hex('#f0935a');
/** How many steps the stones warm up in. */
const WARMTHS = 3;
/** The ring of stones in two halves. Their insides catch the light of the fire. */
const ring = cached((key) => {
  const [half, warm] = key.split(' ');
  const front = half === 'front';
  const glow = Number(warm) / WARMTHS;
  const d = new Layer(52, 30, 26, 18);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    if (Math.sin(a) > -0.15 !== front) continue;
    const x = Math.round(Math.cos(a) * 19);
    const y = Math.round(Math.sin(a) * 6.5) + 1;
    ell(d, x, y, 3.2, 2.2, STONES[1]);
    rect(d, x - 2, y - 2, 4, 1, mix(STONES[2], GLOW, front ? glow * 0.8 : 0));
    rect(d, x - 2, y + 2, 5, 1, STONES[0]);
    if (!front) rect(d, x - 2, y + 1, 5, 1, mix(STONES[1], GLOW, glow * 0.6));
    const inner = x + (x < 0 ? 3 : -3);
    if (Math.abs(x) > 8) rect(d, inner, y - 1, 1, 3, mix(STONES[1], GLOW, glow * 0.8));
  }
  outline(d, INK);
  return d;
});

/** Below this the flames sink into the logs, until only hot coals are left. */
const DYING = 0.2;

/** Charred to bare. */
const WOOD = ramp('#2e1a18', '#4a2b20', '#6e4530', '#8f5a38', '#d9a873');
const THICK = 3;

/** Wood that glows where the flames touch it, brightest along the top and in the middle. */
function drawBurningLog(
  d: Layer,
  t: number,
  fire: number,
  log: Log,
  colors: Color[],
  dark: number,
) {
  const [x0, y0] = log.near;
  const [x1] = log.far;
  const s = new Layer(52, 30, 26, 18);
  const way = Math.sign(x1 - x0);
  // As the last flames sink, the wood they leave behind still glows, then cools once they're gone.
  const coals = 0.95 * clamp((DYING - fire) / (DYING * 0.4)) * clamp(fire / 0.015);
  for (let x = x0; x !== x1; x += way) {
    const y = middleOf(log, x);
    const near = 1 - Math.abs(x) / 17;
    for (let v = -THICK; v <= THICK; v++) {
      const depth = (v + THICK) / (THICK * 2);
      const heat =
        near * Math.max(coals, Math.min(1, fire * 1.7)) -
        depth * 0.75 +
        (noise(x * 0.35, v * 0.6 + t * 1.5) - 0.5) * 0.4;
      const bark = depth < 0.2 ? 3 : depth < 0.65 ? 2 : 1;
      const char = near > 0.6 ? 1 : 0;
      const wood = mix(WOOD[bark - char], DARK, dark);
      s.set(x, y + v, heat > 0.62 ? colors[2] : heat > 0.36 ? colors[3] : wood);
    }
  }
  ell(s, x0, y0, 1.4, THICK, mix(WOOD[4], DARK, dark));
  ell(s, x0, y0, 0.4, 1, mix(WOOD[2], DARK, dark));
  outline(s, INK);
  // No line along the top where it burns, so the wood runs into the flames.
  if (fire > 0.02)
    for (let x = -11; x <= 11; x++)
      for (let y = -18; y < 0; y++)
        if (s.get(x, y)) {
          s.set(x, y, 0);
          break;
        }
  stamp(d, s, 0, 0);
}
/** A few embers that stay lit in the ashes, and breathe. */
function drawEmbers(d: Layer, t: number) {
  for (let i = 0; i < 9; i++) {
    const glow = Math.sin(t * 1.6 + i * 2.3);
    if (glow > -0.4) d.set(-8 + i * 2, 4 - (i % 3), FIRE[glow > 0.4 ? 1 : 3]);
  }
}
/** Round puffs you can see through, that spread as they rise. A dying fire smokes the most. */
function drawSmoke(d: Layer, t: number, fire: number, high: number) {
  const puffs = fire < 0.3 ? 8 : 5;
  for (let i = 0; i < puffs; i++) {
    const age = (t * 0.22 + i / puffs) % 1;
    const r = 1.5 + age * 4;
    const cx = Math.round(Math.sin(age * 5 + i * 2) * (1 + age * 4) + age * 5);
    const cy = Math.round(-high - 2 - age * 46);
    const amount = age < 0.6 ? 0.4 : 0.22;
    for (let y = -6; y <= 6; y++)
      for (let x = -6; x <= 6; x++)
        if (Math.hypot(x, y) <= r) d.blend(cx + x, cy + y, SMOKE, amount);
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
  const burning = left > 0.15 ? colors : FIRE;
  const dark = 0.45 * (1 - Math.round(clamp(fire * 3) * 3) / 3);
  const dim = { tint: DARK, amount: dark };
  const warm = Math.round(clamp(fire * 1.6) * WARMTHS);
  // Eases the last flames down to a flicker, so the fire never just disappears.
  const last = clamp(fire / DYING);
  const high = (6 + 32 * fire) * (1 + leap * left) * (0.3 + 0.7 * last);
  const wide = (6 + 9.5 * fire) * (1 + leap * left * 0.3) * (0.45 + 0.55 * last);
  drawSmoke(d, t, fire, fire > 0.02 ? high : 2);
  ell(d, 0, 0, 16, 5, hex('#2a1a1c'));
  stamp(d, ring('back ' + warm), 0, 0, dim);
  for (const log of LOGS) drawBurningLog(d, t, fire, log, burning, dark);
  // One fire, with one hot middle, that wraps the wood it burns.
  if (fire > 0.02) drawFlames(d, t, high, wide, burning);
  drawEmbers(d, t);
  stamp(d, ring('front ' + warm), 0, 0, dim);
}

export function drawSparks(d: Layer, sparks: Spark[]) {
  for (const { x, y, left, colors } of sparks) d.set(x, y, at(colors, 1 - left));
}
