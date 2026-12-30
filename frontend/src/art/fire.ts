import type { Rarity } from '../../../shared/api';
import { at, clamp, mix, noise, ramp, rect, smooth, type Layer } from './draw';
import { DARK, FIRE, GOLD, HONEY, SMOKE } from './palette';
import { isTent } from './tent';
import type { SceneView, Spark } from './view';

/** The flames are held for a few frames at a time, like a hand-drawn loop. */
const FLAME_FPS = 8;
const held = (t: number) => Math.floor(t * FLAME_FPS) / FLAME_FPS;

/** How bright the fire is right now, 0 to 1. */
export const flicker = (t: number) => noise(held(t) * 1.7, 5);

/** How much higher the flames leap for an answer, and how long they stay up and take to settle. */
const LEAPS: Record<Rarity, { high: number; stay: number; settle: number }> = {
  common: { high: 0.32, stay: 0.37, settle: 0.4 },
  uncommon: { high: 0.44, stay: 0.55, settle: 0.4 },
  rare: { high: 0.58, stay: 0.82, settle: 0.4 },
  legendary: { high: 1.35, stay: 1, settle: 1.6 },
};
const easeOut = (k: number) => 1 - (1 - clamp(k)) ** 3;
/** How much higher they are this many seconds after it went in. */
export function leapAt(rarity: Rarity, age: number) {
  const { high, stay, settle } = LEAPS[rarity];
  return high * easeOut(age / 0.1) * (1 - smooth(clamp((age - stay) / settle)));
}
/** How many of the layers of flame are gold after honey. It drains from the edge in. */
const goldAt = (age: number) => (age < 1.6 ? 3 : age < 1.85 ? 2 : age < 2.1 ? 1 : 0);
/** Below this the flames sink into the logs, until only hot coals are left. */
const DYING = 0.2;

/** Where each one stands, from -1 (left) to 1, and its share of the size. The big one is in front. */
const TONGUES = [
  { x: -0.75, high: 0.5, wide: 0.5 },
  { x: 0.8, high: 0.6, wide: 0.45 },
  { x: 0, high: 1, wide: 1 },
];
/** How high the biggest one gets when it flickers, as a share of the usual. */
const TALLEST = 1.15;
/** The same flames drawn smaller and hotter inside themselves. */
const SIZES = [1, 0.68, 0.36];

function drawFlames(d: Layer, t: number, high: number, wide: number, gold: number) {
  SIZES.forEach((size, n) => {
    const color = (n < SIZES.length - gold ? FIRE : GOLD)[SIZES.length - 1 - n];
    for (const tongue of TONGUES) {
      const top =
        high * tongue.high * size * (TALLEST - 0.3 + 0.3 * noise(t * 2.4, tongue.x * 9 + 5));
      for (let up = 0; up < top; up++) {
        const k = up / top;
        // Fullest a quarter of the way up, then in to a tip.
        const shape = k < 0.22 ? 0.72 + k * 1.3 : 1.12 * (1 - ((k - 0.22) / 0.78) ** 1.25);
        const half = wide * tongue.wide * size * shape;
        const sway = Math.sin(k * 3.6 - t * 5 + tongue.x * 3) * k * 2;
        const middle = tongue.x * wide * (1 - k * 0.35) + sway;
        const left = Math.round(middle - half);
        rect(d, left, -1 - up, Math.round(middle + half) - left + 1, 1, color);
      }
    }
  });
}

const WOOD = ramp('#2e1a18', '#4a2b20', '#6e4530');
/** Half the length of a log. */
const LONG = 8;
/** Two crossed logs that glow along the top where the flames touch them. */
function drawLogs(d: Layer, t: number, fire: number, dark: number) {
  // As the last flames sink, the wood they leave behind still glows, then cools once they're gone.
  const coals = 0.8 * clamp(fire / 0.015);
  const hot = Math.max(coals, clamp(fire * 1.6));
  for (const way of [1, -1])
    for (let x = -LONG; x <= LONG; x++) {
      const y = Math.round(-0.5 - (x * way * 1.5) / LONG);
      const heat = (1 - Math.abs(x) / LONG) * hot;
      const glows = heat > 0.45 + noise(x + LONG, t * 1.5) * 0.3;
      d.set(x, y - 1, glows ? FIRE[2] : mix(WOOD[2], DARK, dark));
      rect(d, x, y, 1, 2, mix(WOOD[way > 0 ? 0 : 1], DARK, dark));
    }
}
/** A few embers that stay lit in the ashes, and breathe. */
function drawEmbers(d: Layer, t: number) {
  for (let i = 0; i < 5; i++)
    if (Math.sin(t * 1.6 + i * 2.3) > 0) d.set(-4 + i * 2, -(i % 2), FIRE[3]);
}
/** Round puffs you can see through, that spread as they rise. */
function drawSmoke(d: Layer, t: number, high: number) {
  for (let i = 0; i < 4; i++) {
    const age = (t * 0.2 + i / 4) % 1;
    const r = 0.8 + age * 2;
    const cx = Math.round(Math.sin(age * 5 + i * 2) * (1 + age * 3) + age * 4);
    const cy = Math.round(-high - 3 - age * 34);
    for (let y = -3; y <= 3; y++)
      for (let x = -3; x <= 3; x++)
        if (Math.hypot(x, y) <= r) d.blend(cx + x, cy + y, SMOKE, age < 0.6 ? 0.3 : 0.16);
  }
}

type FireState = Pick<SceneView, 't' | 'fire'> &
  Partial<Pick<SceneView, 'leap' | 'honeys'>> & { room?: number };
/** However little room there is, an answer makes them leap at least this much. */
const LEAST_LEAP = 0.3;
/** The flames never leap out of their `room`, which is how high they can go, in art pixels. */
export function drawFire(d: Layer, { t, fire, leap = 0, honeys = [], room = Infinity }: FireState) {
  t = held(t);
  fire = clamp(fire);
  const gold = Math.max(0, ...honeys.map(goldAt));
  // Eases the last flames down to a flicker, so the fire never just disappears.
  const last = clamp(fire / DYING);
  const usual = (5 + 19 * fire) * (0.3 + 0.7 * last);
  leap = Math.min(leap, Math.max(LEAST_LEAP, room / (usual * TALLEST) - 1));
  const high = usual * (1 + leap);
  const wide = (3 + 4.2 * fire) * (1 + leap * (honeys.length ? 0.75 : 0.3)) * (0.5 + 0.5 * last);
  drawSmoke(d, t, high);
  drawLogs(d, t, fire, 0.4 * (1 - clamp(fire * 3)));
  if (fire > 0.02) drawFlames(d, t, high, wide, gold);
  else drawEmbers(d, t);
}

const RING_FOR = 0.55;
/** It lies on the ground, so it's this much flatter than a circle. */
const FLAT = 0.32;
/** The ground ends here, at the lake. */
const SHORE = -26;
const halfWidth = (r: number, y: number) => r * Math.sqrt(Math.max(0, 1 - (y / (r * FLAT)) ** 2));
/** A flat ring of gold that runs out along the ground when honey goes in. */
export function drawRing(d: Layer, age: number) {
  const k = age / RING_FOR;
  if (k > 1) return;
  const r = 12 + 113 * easeOut(k);
  const thick = k < 0.45 ? 6 : k < 0.75 ? 4 : 2;
  const color = HONEY[k < 0.55 ? 2 : 1];
  for (let y = Math.max(SHORE, Math.ceil(-r * FLAT)); y <= r * FLAT; y++) {
    const outer = Math.round(halfWidth(r, y));
    // Half a step further in, or the thin ring would have gaps at the front and back.
    const inner = Math.min(outer, Math.round(halfWidth(r - thick, Math.abs(y) + 0.5)));
    for (let x = inner; x <= outer; x++)
      for (const side of [-x, x]) if (!isTent(side, y)) d.set(side, y, color);
  }
}

export function drawSparks(d: Layer, sparks: Spark[]) {
  for (const { x, y, left } of sparks) d.set(x, y, at(FIRE, 1 - left));
}
