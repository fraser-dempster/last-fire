/*
 * Adapted from Patch's pixelfx (fire/campfire), MIT License, Copyright (c) 2026 Patch, whose tongues,
 * licks, puffs, smoke, embers and sparks follow Sprite Fusion's open-source fire
 * (https://www.spritefusion.com/pixel-art-vfx/fire), MIT License, Copyright (c) 2026 Hugo Duprez.
 */
import type { Rarity } from '../../../shared/api';
import {
  at,
  ball,
  cached,
  clamp,
  hash,
  Layer,
  line,
  mix,
  noise,
  outline,
  ramp,
  stamp,
  type Color,
} from './draw';
import { EDGE, FIRE, SMOKE, STONE } from './palette';
import type { Spark } from './view';

/** Smooth noise from -1 to 1 that never repeats in a night. */
function wave(x: number, seed: number) {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i, seed);
  return (a + (hash(i + 1, seed) - a) * f * f * (3 - 2 * f)) * 2 - 1;
}
const ease = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};

/** How bright the fire is right now, 0.74 to 1: a slow breath and a fast crackle. */
export const flicker = (t: number) =>
  clamp(0.87 + 0.09 * wave(t * 7.3, 1) + 0.04 * wave(t * 19, 2), 0.74, 1);

/** What a burning log does to the fire. Colors are hottest first, like FIRE. */
const FLARES: Record<Rarity, { leap: number; colors: Color[] }> = {
  common: { leap: 0.16, colors: FIRE },
  uncommon: { leap: 0.24, colors: FIRE },
  rare: {
    leap: 0.36,
    colors: ramp(
      '#ffffff',
      '#fffbd6',
      '#fff3a6',
      '#ffe768',
      '#ffd04a',
      '#f5ad22',
      '#c97a14',
      '#8a4d10',
      '#4a2a0c',
    ),
  },
  epic: {
    leap: 0.5,
    colors: ramp(
      '#ffffff',
      '#fbeaff',
      '#ecc8ff',
      '#d3a4ff',
      '#b27cf5',
      '#8d4fe0',
      '#6430b4',
      '#432080',
      '#26124c',
    ),
  },
  legendary: {
    leap: 0.68,
    colors: ramp(
      '#ffffff',
      '#f0ffff',
      '#c8fbff',
      '#94eeff',
      '#62d8f2',
      '#2fb0dc',
      '#1b7cb4',
      '#145586',
      '#0c2f52',
    ),
  },
};

/** The fire at one size. */
interface Blaze {
  t: number;
  fire: number;
  /** How high the tallest tongue stands, and half the width of the whole fire. */
  high: number;
  wide: number;
  /** 0 to 1 while a new log bursts into white flame. */
  white: number;
  colors: Color[];
  /** The share of the way up from which the flames take `colors`. */
  from: number;
}
interface Tongue {
  /** Where it stands, from -1 (left) to 1, and how far back. */
  x: number;
  y: number;
  high: number;
  wide: number;
  /** How big the fire has to be for this one to burn. */
  needs: number;
}
const BACK: Tongue[] = [
  { x: -0.62, y: -6, high: 0.56, wide: 0.24, needs: 0.35 },
  { x: 0.66, y: -6, high: 0.6, wide: 0.24, needs: 0.3 },
  { x: -0.26, y: -7, high: 0.86, wide: 0.3, needs: 0.1 },
  { x: 0.32, y: -7, high: 0.92, wide: 0.28, needs: 0.2 },
];
const FRONT: Tongue[] = [
  { x: -0.84, y: -2, high: 0.26, wide: 0.17, needs: 0.25 },
  { x: 0.86, y: -2, high: 0.3, wide: 0.17, needs: 0.2 },
  { x: -0.46, y: -4, high: 0.66, wide: 0.3, needs: 0 },
  { x: 0.48, y: -4, high: 0.74, wide: 0.28, needs: 0.04 },
  { x: 0, y: -5, high: 1.04, wide: 0.42, needs: 0 },
];

// Flames are added up as heat first and colored after, so tongues melt into each other at the foot
// and still part at the tips.
const W = 76;
const H = 160;
const LOW = 4;
const heat = new Float32Array(W * H);

function heatTongue(
  t: number,
  seed: number,
  x: number,
  y: number,
  high: number,
  wide: number,
  sweep: number,
  hot: number,
  from = 0,
) {
  if (high < 2 || wide < 0.5) return;
  const top = Math.min(H - 1, Math.floor(high));
  // Any more than this and a tall tongue zigzags like a snake.
  const bend = Math.min(5.5, 1 + high * 0.1);
  const crackle = Math.min(0.45, high * 0.014);
  for (let r = Math.floor(from * high); r <= top; r++) {
    const row = r + LOW - Math.round(y);
    if (row < 0 || row >= H) continue;
    const u = r / high;
    const foot = Math.min(1, (r - from * high + 1.5) / 4);
    // The waves climb the tongue: that's what makes it look like it's rising.
    const half =
      wide * (1 - u) ** 1.1 * foot * (1 + 0.42 * wave(t * 6 - r * 0.15, seed)) +
      crackle * wave(t * 11 - r * 0.4, seed + 1);
    if (half < 0.35) continue;
    const cx =
      W / 2 + x + sweep * u * u + wave(t * 3.8 - r * 0.075, seed + 2) * Math.min(1, u * 1.6) * bend;
    const x0 = Math.max(0, Math.round(cx - half));
    const x1 = Math.min(W - 1, Math.round(cx + half));
    for (let px = x0; px <= x1; px++) {
      const v = Math.max(0.01, 1 - Math.abs(px - cx) / half) * (1.08 - u * 0.86) * hot;
      const i = row * W + px;
      const old = heat[i];
      heat[i] = v > old ? v + old * 0.3 : old + v * 0.3;
    }
  }
}

const height = (b: Blaze, g: Tongue, seed: number, t: number) => {
  const burning = ease((b.fire - g.needs) / 0.16 + (g.needs ? 0 : 0.6));
  const leap = Math.max(0, wave(t * 2.6, seed + 5) - 0.35) * 0.4;
  return b.high * g.high * burning * (0.84 + 0.17 * wave(t * 3.3, seed + 6) + leap);
};
const sweep = (g: Tongue, seed: number, high: number, t: number) =>
  wave(t * 2.2, seed + 7) * (1 + high * 0.09) + wave(t * 0.67, 90) * high * 0.09 - g.x * high * 0.1;

/** Flames that leap off the logs, tear loose and burn up in the air. */
function leapers(b: Blaze, seed: number, count: number, y: number) {
  for (let i = 0; i < count; i++) {
    const beat = b.t * (1.5 + hash(i, seed) * 0.6) + hash(i, seed + 1) * 9;
    const turn = Math.floor(beat);
    const age = beat - turn;
    const pick = hash(turn * 31 + i, seed + 2);
    const x = (hash(turn * 31 + i, seed + 3) - 0.5) * 1.5;
    const room = ease(b.fire * 5 - i * 0.7);
    const high =
      b.high *
      room *
      (0.5 + pick * 0.62) *
      (1 - Math.abs(x) * 0.45) *
      (0.25 + 0.75 * ease(age * 2.2));
    const torn = clamp((age - 0.42) / 0.58);
    const wide = b.wide * (0.15 + 0.1 * pick) * (1 - torn * 0.7);
    const lean = (hash(turn, i + seed) - 0.5) * high * 0.4 - x * high * 0.15;
    heatTongue(
      b.t,
      seed + turn * 7 + i,
      x * b.wide,
      y,
      high * (1 + torn * 0.18),
      wide,
      lean,
      0.85 - torn * 0.4,
      torn,
    );
  }
}

/** Heat to a step of the ramp. Below the first is empty. */
const STEPS = [1.04, 0.84, 0.62, 0.42, 0.22, 0.075];
function paintHeat(d: Layer, b: Blaze, cool: number, seed: number) {
  const reach = b.high * 1.25;
  const rough = 0.35 + 0.65 * ease(b.fire * 1.4);
  for (let row = 0; row < H; row++) {
    const y = LOW - row;
    const u = clamp(row / reach);
    const start = Math.round(y + d.oy) * d.w;
    const seen = y + d.oy >= 0 && y + d.oy < d.h;
    for (let px = 0; px < W; px++) {
      const i = row * W + px;
      let v = heat[i];
      if (!v) continue;
      heat[i] = 0;
      // Darker streaks climb through the flames, bending as they go.
      const bend = 3 * wave(row * 0.09 - b.t * 3, seed + 3);
      const grain = noise((px + bend) * 0.21 + seed, row * 0.085 - b.t * 4) - 0.5;
      v += grain * (0.22 + u * 0.75) * rough;
      if (v <= 0 || !seen) continue;
      v += b.white * 0.7;
      let step = 0;
      while (step < STEPS.length && v < STEPS[step]) step++;
      const x = px + Math.round(d.ox) - W / 2;
      if (x < 0 || x >= d.w) continue;
      const colors = u + grain * 0.3 > b.from ? b.colors : FIRE;
      d.data[start + x] = colors[Math.min(8, step + cool)];
    }
  }
}

/** A solid disc. */
function spot(d: Layer, x: number, y: number, r: number, color: Color) {
  if (r < 0.7) return d.set(x, y, color);
  for (let j = Math.ceil(y - r); j <= y + r; j++) {
    const half = Math.sqrt(r * r - (j - y) * (j - y));
    for (let i = Math.ceil(x - half); i <= x + half; i++) d.set(i, j, color);
  }
}
function mist(d: Layer, x: number, y: number, r: number, color: Color, amount: number) {
  if (amount < 0.02) return;
  for (let j = Math.ceil(y - r); j <= y + r; j++) {
    const half = Math.sqrt(r * r - (j - y) * (j - y));
    for (let i = Math.ceil(x - half); i <= x + half; i++) d.blend(i, j, color, amount);
  }
}

/**
 * Calls `draw` for each of `count` particles, each on its own beat. `turn` changes every time one is
 * reborn, so it never does the same thing twice.
 */
function particles(
  t: number,
  count: number,
  life: number,
  seed: number,
  draw: (random: (n: number) => number, age: number, i: number) => void,
) {
  for (let i = 0; i < count; i++) {
    const beat = t / (life * (0.75 + hash(i, seed) * 0.5)) + hash(i, seed + 1);
    const turn = Math.floor(beat);
    draw((n) => hash(turn * 53 + i, seed + 2 + n), beat - turn, i);
  }
}

/** Smoke curls off the top. A dying fire smokes the most. */
function smoke(d: Layer, b: Blaze) {
  const count = b.fire < 0.02 ? 22 : 16;
  const thick = b.fire < 0.02 ? 0.75 : 0.8 - 0.45 * ease(b.fire * 1.6);
  const top = b.fire < 0.02 ? 6 : 6 + b.high * 0.8;
  particles(b.t, count, 3.4, 300, (random, age) => {
    const size = (b.fire < 0.02 ? 1 : 1.8) * (0.7 + random(0) * 0.7);
    const rise = top + age * (34 + random(1) * 14);
    // Each puff keeps the sway the plume had when it left, so the wiggle climbs.
    const x =
      wave((b.t - age * 3.4) * 0.8, 60) * (1.5 + 8 * age) + (random(2) - 0.5) * 4 + age * age * 9;
    const amount = Math.min(1, age * 9) * Math.min(1, (1 - age) * 1.8) * thick;
    const r = size * (0.9 + age * 2.1);
    const color = at(SMOKE, age * 0.7);
    mist(d, x, -rise, r, color, amount * 0.45);
    mist(d, x + r * 0.1, -rise + r * 0.15, r * 0.65, color, amount * 0.6);
  });
}

/** Licks torn off the tips, and little puffs of flame that burn out above them. */
function licks(d: Layer, b: Blaze) {
  const tongues = FRONT.length;
  particles(b.t, 16, 0.36, 220, (random, age, i) => {
    const g = i % 3 ? FRONT[i % tongues] : BACK[i % BACK.length];
    const seed = (i % 3 ? 20 : 120) + (i % 3 ? i % tongues : i % BACK.length) * 10;
    const born = b.t - age * 0.36;
    const high = height(b, g, seed, born);
    if (high < 5) return;
    const x = g.x * b.wide * 0.8 + sweep(g, seed, high, born) * 0.85 + (random(0) - 0.5) * 4;
    const y =
      g.y - high * (0.86 + random(1) * 0.12) - age * (6 + random(2) * 9) * Math.min(1, high / 24);
    const r = (0.8 + random(3) * 1.1) * (0.5 + 0.5 * Math.min(1, high / 30)) * (1 - age * 0.7);
    const colors = b.from < 0.9 ? b.colors : FIRE;
    spot(d, x, y, r + 0.5, colors[age < 0.5 ? 5 : 6]);
    if (age < 0.65) spot(d, x, y + 0.3, r * 0.55, colors[age < 0.3 ? 2 : 4]);
  });
}

/** Embers ride the heat up, wander, cool and blink out. */
function embers(d: Layer, b: Blaze) {
  const colors = b.from < 0.95 ? b.colors : FIRE;
  particles(b.t, Math.round(3 + b.fire * 15), 2.1, 500, (random, age, i) => {
    if (age > 0.72 && Math.sin(b.t * 38 + i * 2) < 0) return;
    const rise =
      b.high * (0.15 + random(0) * 0.5) +
      (14 + b.high * (0.5 + random(1) * 0.7)) * (1 - (1 - age) ** 1.7);
    const spread = (random(2) - 0.5) * b.wide * 1.6;
    const x = spread * (0.5 + age * 1.3) + Math.sin(age * 5 + random(3) * 6) * (2 + 4 * age);
    d.set(x, -4 - rise, colors[age < 0.35 ? 1 : age < 0.6 ? 3 : age < 0.8 ? 4 : 6]);
    if (random(4) > 0.8 && age < 0.55) d.set(x, -3 - rise, colors[5]);
  });
}

const WOOD = ramp('#170c0c', '#2a1712', '#4a2a1a', '#74452a', '#a86f3e', '#d9a463');
const ASH = ramp('#14141c', '#20202b', '#32323f', '#4a4a57', '#676672', '#8b8992');
/** Near end to far end. The near ends stick out over the stones. */
const LOGS: [x0: number, y0: number, x1: number, y1: number][] = [
  [-14, -3, 13, -11],
  [14, -2, -13, -12],
];
/** How much of each log lies in front of the flames. */
const NEAR = 8;
const RING = 15;

/** The hearth in parts, so the flames can stand between them. Drawn once for each amount of heat. */
const hearth = cached((key) => {
  const [half, step] = key.split(' ');
  const warm = Number(step) / 4;
  const d = new Layer(60, 40, 30, 26);
  const stones = STONE.night.map((cold, i) => mix(cold, (STONE.lit ?? STONE.night)[i], warm));
  const wood = ASH.map((ash, i) => mix(ash, WOOD[i], Math.min(1, warm * 1.6)));
  const front = half === 'front';
  if (half === 'far' || half === 'near') {
    for (const [x0, y0, x1, y1] of LOGS) {
      const s = new Layer(60, 40, 30, 26);
      const long = Math.hypot(x1 - x0, y1 - y0);
      for (let k = 0; k <= long; k += 0.5)
        for (let v = -3; v <= 3; v += 0.5) {
          const x = x0 + ((x1 - x0) * k) / long;
          const y = y0 + ((y1 - y0) * k) / long + v;
          if (half === 'near' && k > NEAR) continue;
          // Bark at the ends, charred towards the middle.
          const char = clamp(1.7 - Math.abs(x) / 7) * 2;
          const groove = hash(Math.floor(k / 4), Math.round(v)) < 0.3 ? 1 : 0;
          const bark = v < -1.8 ? 4 : v < -0.2 ? 3 : v < 1.6 ? 2 : 1;
          s.set(x, y, wood[Math.max(0, Math.round(bark - groove - char))]);
        }
      ball(s, x0, y0, 2.6, 3.4, { colors: [wood[5]] });
      ball(s, x0, y0, 1.6, 2.2, { colors: [wood[4]] });
      ball(s, x0, y0, 0.6, 1.1, { colors: [wood[2]] });
      outline(s, EDGE);
      stamp(d, s, 0, 0);
    }
    return d;
  }
  if (!front) {
    for (let y = -6; y <= 6; y++)
      for (let x = -19; x <= 19; x++)
        if (Math.hypot(x / 19, y / 6) < 1)
          d.set(x, y, hash(x, y) > 0.8 ? wood[2] : wood[hash(x >> 1, y) > 0.5 ? 0 : 1]);
  }
  for (let i = 0; i < RING; i++) {
    const a = ((i + 0.3) / RING) * Math.PI * 2;
    const x = Math.cos(a) * 19.5;
    const y = Math.sin(a) * 6;
    if (y > -0.5 !== front) continue;
    // The side that faces the flames is the bright one.
    const r = 2.9 + hash(i, 5) * 0.9;
    const s = new Layer(60, 40, 30, 26);
    ball(s, x, y, r, r * 0.85, {
      colors: stones,
      light: [-Math.cos(a) * 0.75, front ? -0.75 : 0.35, 0.45],
      fur: 0.3,
    });
    outline(s, EDGE);
    stamp(d, s, 0, 0);
  }
  return d;
});

/** Something that glows in the wood, from 0 to 1, and breathes even when the fire is out. */
const glowing = (t: number, fire: number, i: number) => {
  const keen = hash(i, 73);
  const breath = 0.5 + 0.5 * Math.sin(t * (1.4 + keen) + hash(i, 72) * 9);
  return breath * 0.5 + Math.min(0.75, fire * 2.2) + 0.12 - keen * 0.75;
};
const coal = (glow: number) =>
  FIRE[glow > 0.85 ? 2 : glow > 0.65 ? 3 : glow > 0.45 ? 4 : glow > 0.3 ? 5 : glow > 0.18 ? 6 : 7];

/** The bed of coals under the logs. */
function coals(d: Layer, t: number, fire: number) {
  for (let i = 0; i < 80; i++) {
    const glow = glowing(t, fire, i);
    if (glow < 0.08) continue;
    const a = hash(i, 70) * 7;
    const out = Math.sqrt(hash(i, 71));
    const x = Math.round(Math.cos(a) * out * 14);
    const y = Math.round(Math.sin(a) * out * 4);
    d.set(x, y, coal(glow));
    d.set(x + 1, y, coal(glow - 0.15));
  }
}
/** Embers in the cracks along the charred logs. */
function cracks(d: Layer, t: number, fire: number) {
  for (let i = 0; i < 26; i++) {
    const glow = glowing(t, fire, i + 100);
    if (glow < 0.1) continue;
    const [x0, y0, x1, y1] = LOGS[i % LOGS.length];
    const k = 0.2 + hash(i, 74) * 0.6;
    const x = x0 + (x1 - x0) * k;
    const y = y0 + (y1 - y0) * k + (hash(i, 75) - 0.5) * 4;
    d.set(x, y, coal(glow));
    if (i % 3) d.set(x + (i % 2 ? 1 : -1), y, coal(glow - 0.2));
  }
}

export function drawFire(
  d: Layer,
  { t, fire, flare }: { t: number; fire: number; flare: { rarity: Rarity; left: number } | null },
) {
  fire = clamp(fire);
  const { leap, colors } = FLARES[flare?.rarity ?? 'common'];
  const left = clamp(flare?.left ?? 0);
  // Up fast, down slowly.
  const jump = Math.min(1, (1 - left) * 5) * left ** 1.3 * 1.5;
  const b: Blaze = {
    t,
    fire,
    high:
      (57 * fire + 4 * ease(fire * 14)) * (1 + leap * jump) +
      22 * leap * jump * Math.min(1, fire * 12),
    wide: (6.5 + 13 * fire ** 0.9) * (1 + leap * jump * 0.35),
    white: left > 0.88 ? 1 : left * 0.25,
    colors,
    // The new color sweeps up the flames and leaves by the tips.
    from: left > 0 ? 1.1 - left * 1.3 : 2,
  };
  const warm = Math.round(clamp(fire * 5) * 4);
  smoke(d, b);
  stamp(d, hearth('back ' + warm), 0, 0);
  coals(d, t, fire);
  stamp(d, hearth('far ' + warm), 0, 0);
  cracks(d, t, fire);
  if (fire > 0.01) {
    const thin = Math.min(1, 0.45 + fire);
    BACK.forEach((g, i) => {
      const seed = 120 + i * 10;
      const high = height(b, g, seed, t);
      heatTongue(
        t,
        seed,
        g.x * b.wide * 0.8,
        g.y,
        high,
        g.wide * b.wide * thin,
        sweep(g, seed, high, t),
        0.8,
      );
    });
    leapers(b, 700, 3, -6);
    paintHeat(d, b, 1, 30);
    FRONT.forEach((g, i) => {
      const seed = 20 + i * 10;
      const high = height(b, g, seed, t);
      heatTongue(
        t,
        seed,
        g.x * b.wide * 0.8,
        g.y,
        high,
        g.wide * b.wide * thin,
        sweep(g, seed, high, t),
        1,
      );
    });
    leapers(b, 800, 3, -3);
    paintHeat(d, b, 0, 0);
    licks(d, b);
  }
  stamp(d, hearth('near ' + warm), 0, 0);
  stamp(d, hearth('front ' + warm), 0, 0);
  if (fire > 0.01) embers(d, b);
}

/** A streak along the way it's going, hot at the head. */
export function drawSparks(d: Layer, sparks: Spark[], t: number) {
  sparks.forEach(({ x, y, vx, vy, left, colors }, i) => {
    if (left <= 0 || (left < 0.3 && Math.sin(t * 45 + i * 2.4) < 0)) return;
    const head = at(colors, (1 - left) * 0.8);
    const tail = at(colors, (1 - left) * 0.8 + 0.45);
    const speed = Math.hypot(vx, vy);
    if (speed > 25) {
      const long = Math.min(7, 1 + speed * 0.035) / speed;
      line(d, x - vx * long, y - vy * long, x, y, tail);
      line(d, x - vx * long * 0.4, y - vy * long * 0.4, x, y, head);
    }
    d.set(x, y, left > 0.7 ? colors[0] : head);
  });
}
