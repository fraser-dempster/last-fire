// The banks of mist are adapted from Patch's pixelfx (weather/fog), MIT License, Copyright (c) 2026
// Patch, which follows Sprite Fusion's open-source fog
// (https://www.spritefusion.com/pixel-art-vfx/fog), MIT License, Copyright (c) 2026 Hugo Duprez.
import {
  at,
  ball,
  cached,
  clamp,
  hash,
  hex,
  Layer,
  limb,
  line,
  noise,
  outline,
  ramp,
  rect,
  stamp,
  type Color,
} from './draw';
import { Land } from './land';
import { drawSteam, paintMug } from './mug';
import { EDGE } from './palette';
import { paintTent } from './tent';

const BONE = ramp('#5b4a44', '#9a8468', '#d3c09a', '#f6ecce');
const MOSS = ramp('#24331f', '#3f5a2b', '#6f8a3b', '#a9b75a');
const BROWN = ramp('#211716', '#3b2a24', '#5d4535', '#87684b', '#b8956a');
const PLUM = ramp('#2a1220', '#4d2032', '#7d3843', '#ae5b52', '#dd9270');
const ASH = ramp('#2b2739', '#4b465c', '#757087', '#a39cae', '#d6cfd2');
const FEATHER = ramp('#10131f', '#1c2740', '#2d4560', '#4b7284', '#8fb5ac');
const HORN = ramp('#5a3418', '#9a6424', '#d99a38', '#f8d27a');
const MAW = ramp('#1d070d', '#4a1420', '#8a2c33');
const CLOTH = ramp('#8d2f2b', '#c84b3a', '#e9d9bd', '#fff6df');

/** What moonlight leaves of them: nearly nothing, and a cool line along the top. */
const NIGHT = ramp('#03050c', '#060a15', '#0b1220');
const MOONLIT = hex('#36507c');
const MOONLIT_BONE = ramp('#141c2e', '#26334d', '#46587a', '#8296b4');

interface Pose {
  morning: boolean;
  /** Breathing in. */
  up: 0 | 1;
  /** 0 is standing still, 1 and 2 are the two halves of a step. */
  step: 0 | 1 | 2;
  nod: 0 | 1 | 2;
  look: -1 | 0 | 1;
  shut: boolean;
  mug: boolean;
}
interface Monster {
  body(d: Layer, pose: Pose): void;
  eyes(d: Layer, pose: Pose): void;
  /** The foot of the mug, when they're holding one. */
  mug: [x: number, y: number];
}

/** Locks of hair that hang over each other, over a rounded shape. */
function shag(
  d: Layer,
  [cx, cy, rx, ry]: [x: number, y: number, rx: number, ry: number],
  long: number,
  colors: Color[],
  seed: number,
) {
  const rows = Math.round((ry * 2) / 3);
  for (let r = rows; r >= 0; r--) {
    const v = (r / rows) * 2 - 1;
    const half = Math.sqrt(1 - v * v * 0.92) * rx;
    for (let i = -half + (r % 2) * 1.5; i <= half; i += 3) {
      const luck = hash(Math.round(i * 3) + seed, r + seed);
      const end = long * (0.6 + luck * 0.7);
      const lit = 0.52 + (i / rx) * 0.28 - v * 0.24 + (luck - 0.5) * 0.3;
      for (let k = 0; k < end; k++) {
        const x = cx + i + (i / rx) * k * 0.35 + (luck - 0.5) * k * 0.4;
        const step = lit * colors.length - (k < 1 ? 1.6 : k < end - 2 ? 0.6 : 0);
        d.set(x, cy + v * ry + k, colors[clamp(Math.floor(step), 0, colors.length - 1)]);
        if (k < end * 0.55)
          d.set(
            x + 1,
            cy + v * ry + k,
            colors[clamp(Math.floor(step - 0.7), 0, colors.length - 1)],
          );
      }
    }
  }
}
/** Small hard shapes are placed by hand. Letters pick a color, dots are empty. */
function dots(d: Layer, x: number, y: number, rows: string[], colors: Record<string, Color>) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== '.') d.set(x + i, y + j, colors[row[i]]);
  });
}
const BONES = { 0: BONE[0], 1: BONE[1], 2: BONE[2], 3: BONE[3], k: MAW[0] };

const SKULL = [
  '..1222221..',
  '.122333221.',
  '12233333221',
  '1kkk333kkk1',
  '1kkkk3kkkk1',
  '.kkkk3kkkk.',
  '.1kk232kk1.',
  '..1223221..',
  '..0123210..',
  '...12321...',
  '...1k2k1...',
  '...1k2k1...',
  '...01210...',
  '....1.1....',
];
/** One antler, from the skull out. The other one is its mirror image. */
const ANTLER: [x0: number, y0: number, x1: number, y1: number][] = [
  [3, 0, 7, -3],
  [7, -3, 12, -4],
  [12, -4, 16, -8],
  [16, -8, 15, -13],
  [6, -3, 5, -7],
  [10, -4, 10, -9],
  [10, -9, 8, -12],
  [16, -8, 19, -11],
];

const spirit: Monster = {
  mug: [11, -10],
  body(d, { up, step, nod, mug, morning }) {
    const fur = { colors: BROWN, fur: 0.5 };
    const stride = step === 1 ? 2 : step === 2 ? -2 : 0;
    const top = -23 - up;
    limb(d, [-4, -11, 3], [-5 - stride, -2, 2], { ...fur, lift: -0.2 });
    limb(d, [4, -11, 3], [4 + stride, -2, 2], fur);
    for (const foot of [-5 - stride, 4 + stride]) rect(d, foot - 1, -2, 4, 2, BONE[0]);
    limb(d, [-7, top, 3], [-11, -8, 2], { ...fur, lift: -0.18 });
    for (const i of [-13, -11, -9]) line(d, i, -7, i, -4, BONE[1]);
    ball(d, 0, -16, 8, 8, fur);
    ball(d, 0, top, 10, 6, fur);
    shag(d, [0, -17, 7, 7], 6, BROWN, 3);
    shag(d, [0, top - 1, 9, 4], 7, BROWN, 9);
    // Moss grows on the shoulders of anything that stands still this long.
    for (let i = -10; i <= 10; i++) {
      const thick = noise(i * 0.4, 4) * 5 - 0.5;
      for (let k = 0; k < thick; k++)
        d.set(i, top - 6 + (i * i) / 20 + k, at(MOSS, 0.9 - k * 0.25));
    }
    if (mug) {
      paintMug(d, 11, -10);
      limb(d, [9, top, 3], [13, -18, 2], fur);
      limb(d, [13, -18, 2], [8, -14, 1.6], fur);
      for (const j of [-15, -13, -11]) line(d, 6, j, 9, j, BONE[2]);
    } else {
      limb(d, [8, top, 3], [11, -8, 2], fur);
      for (const i of [9, 11, 13]) line(d, i, -7, i, -4, BONE[2]);
    }
    const x = 1;
    const y = -36 - up + nod * 2;
    for (const side of [-1, 1])
      for (const [x0, y0, x1, y1] of ANTLER) {
        line(d, x + side * x0, y + y0 + 1, x + side * x1, y + y1 + 1, BONE[1]);
        line(d, x + side * x0, y + y0, x + side * x1, y + y1, BONE[side > 0 ? 2 : 1]);
      }
    dots(d, x - 5, y, SKULL, BONES);
    // Somebody has settled in up there.
    if (morning)
      dots(d, x - 14, y - 9, ['..rr..', '.krrr.', '.wrrrr', '.www.r'], {
        r: CLOTH[1],
        k: EDGE,
        w: CLOTH[2],
      });
  },
  eyes(d, { morning, shut, look, up, nod }) {
    if (shut) return;
    const y = -32 - up + nod * 2;
    const [bright, dim] = morning ? [HORN[3], HORN[1]] : [hex('#e9ffff'), hex('#58c7e8')];
    for (const x of [-2, 4]) {
      rect(d, x + look - 1, y, 2, 2, dim);
      d.set(x + look, y, bright);
    }
  },
};

const boulder: Monster = {
  mug: [15, -4],
  body(d, { up, step, nod, mug, morning }) {
    const fur = { colors: PLUM, fur: 0.4 };
    const lift = step === 1 ? 2 : step === 2 ? -2 : 0;
    for (const [x, k] of [
      [-7, lift],
      [7, -lift],
    ]) {
      limb(d, [x, -5, 4], [x + 1, -2 - Math.max(0, k), 3.4], { ...fur, lift: -0.2 });
      for (const i of [-2, 0, 2]) d.set(x + 1 + i * 1.5, -Math.max(0, k), BONE[2]);
    }
    const y = -14 - up + nod;
    ball(d, 0, y, 16, 12, fur);
    shag(d, [0, y - 1, 15, 10], 5, PLUM, 21);
    for (const [i, k] of [
      [-6, 2],
      [-3, 4],
      [0, 3],
      [4, 5],
      [7, 2],
    ]) {
      line(d, i, y - 10, i - 2, y - 11 - k, PLUM[2]);
      line(d, i + 1, y - 10, i - 1, y - 10 - k, PLUM[3]);
    }
    // The mouth goes nearly all the way round.
    const open = morning ? 3.4 : 6.5;
    for (let i = -13; i <= 13; i++) {
      const out = i / 13.5;
      const top = y + 1 + out * out * -3;
      const deep = Math.sqrt(1 - out * out) * open;
      for (let k = 0; k <= deep * 1.6; k++) d.set(i, top + k, k > deep * 1.1 ? MAW[1] : MAW[0]);
      d.set(i, top - 1, PLUM[1]);
      d.set(i, top + deep * 1.6 + 1, PLUM[3]);
    }
    const teeth: [x: number, long: number, wide: number, low: boolean][] = [
      [-10, 3, 2, false],
      [-6, 5, 3, false],
      [-1, 3, 3, false],
      [4, 6, 3, false],
      [9, 3, 2, false],
      [-8, 3, 2, true],
      [-3, 5, 3, true],
      [2, 3, 2, true],
      [7, 4, 3, true],
    ];
    for (const [x, long, wide, low] of teeth) {
      const out = (x + 1) / 13.5;
      const base = y + 1 - out * out * 3 + (low ? Math.sqrt(1 - out * out) * open * 1.6 : 0);
      for (let k = 0; k < long; k++)
        for (let i = 0; i < wide * (1 - k / (long + 1)); i++)
          d.set(x + i + (k >> 1), base + (low ? -k : k), BONE[i ? 3 : k ? 2 : 1]);
    }
    ball(d, 1, y - 6, 5, 4.6, { colors: morning ? BONE.slice(1) : [MAW[0]] });
    if (mug) {
      paintMug(d, 15, -4);
      limb(d, [13, y + 4, 2.6], [11, -8, 2], fur);
      for (const j of [-9, -7]) line(d, 10, j, 13, j, BONE[1]);
    } else limb(d, [14, y + 3, 2.6], [16, -4, 2], fur);
    limb(d, [-14, y + 3, 2.6], [-16, -4, 2], { ...fur, lift: -0.2 });
  },
  eyes(d, { morning, shut, look, up, nod }) {
    const y = -20 - up + nod;
    if (shut) {
      if (morning) ball(d, 1, y, 5, 4.6, { colors: PLUM.slice(1, 4) });
      return;
    }
    if (morning) {
      ball(d, 2 + look * 2, y + 1, 2.2, 2.4, { colors: [HORN[0], HORN[1]] });
      rect(d, 2 + look * 2, y, 1, 3, EDGE);
      rect(d, -3, y - 5, 9, 3, PLUM[2]);
      line(d, -3, y - 2, 5, y - 2, PLUM[0]);
      return;
    }
    ball(d, 1, y, 4, 3.6, { colors: ramp('#6f9d1c', '#b9de35', '#ecff87') });
    rect(d, 1 + look, y - 3, 1, 7, NIGHT[0]);
  },
};

const stooped: Monster = {
  mug: [15, -10],
  body(d, { up, step, nod, mug }) {
    const skin = { colors: ASH, fur: 0.25 };
    const back = { ...skin, lift: -0.22 };
    const stride = step === 1 ? 2 : step === 2 ? -2 : 0;
    const top = -30 - up;
    limb(d, [-11, -15, 2.4], [-15 - stride, -8, 1.7], back);
    limb(d, [-15 - stride, -8, 1.7], [-13 - stride, -1, 1.3], back);
    rect(d, -14 - stride, -1, 6, 1, ASH[1]);
    // The far arm
    limb(d, [0, top + 1, 2], [2, -15, 1.5], back);
    limb(d, [2, -15, 1.5], [6 - stride, -2, 1.4], back);
    limb(d, [-10, -15, 2.6], [-6 + stride, -8, 2], skin);
    limb(d, [-6 + stride, -8, 2], [-7 + stride, -1, 1.5], skin);
    rect(d, -8 + stride, -1, 7, 1, ASH[2]);
    limb(d, [-10, -16, 3.6], [-8, -24 - up, 4.2], skin);
    limb(d, [-8, -24 - up, 4.2], [2, top, 4], skin);
    // Ribs, and a spine that shows through
    for (let i = 0; i < 4; i++) line(d, -8 + i * 2, -19 - i * 2, -4 + i * 2, -18 - i * 2, ASH[1]);
    for (let i = 0; i < 6; i++) d.set(-13 + i * 2.4, -23 - up - i * 2 + i * i * 0.1, ASH[1]);
    const y = -26 - up + nod * 2;
    limb(d, [3, top, 2.4], [11, y, 2.4], skin);
    ball(d, 14, y, 6.6, 5.6, skin);
    // Wet strands of hair
    for (const [i, k] of [
      [-5, 9],
      [-3, 5],
      [-1, 3],
      [1, 2],
    ])
      line(d, 13 + i, y - 5, 11 + i * 1.5, y - 5 + k, ASH[0]);
    line(d, 13, y + 4, 17, y + 3, MAW[0]);
    if (mug) {
      paintMug(d, 15, -10);
      limb(d, [3, top + 2, 2.2], [5, -12, 1.6], skin);
      limb(d, [5, -12, 1.6], [10, -13, 1.4], skin);
      for (const j of [-15, -13, -11]) line(d, 9, j, 13, j, ASH[3]);
    } else {
      limb(d, [3, top + 2, 2.2], [10, -14, 1.7], skin);
      limb(d, [10, -14, 1.7], [15 + stride, -2, 1.5], skin);
      for (const i of [13, 15, 17]) line(d, i + stride, -2, i + 1 + stride, 0, ASH[3]);
    }
  },
  eyes(d, { morning, shut, look, up, nod }) {
    const y = -28 - up + nod * 2;
    for (const x of [11, 17]) {
      if (shut) {
        if (morning) line(d, x - 1, y + 1, x + 1, y + 1, ASH[0]);
        continue;
      }
      const [outer, inner] = morning ? [HORN[2], HORN[3]] : [hex('#ff9d2e'), hex('#ffe88a')];
      dots(d, x - 2, y - 1, ['.oo.', 'oiio', 'oiio', '.oo.'], { o: outer, i: inner });
      if (morning) rect(d, x - 1 + (look > 0 ? 1 : 0), y, 1, 2, EDGE);
    }
  },
};

const bird: Monster = {
  mug: [18, -20],
  body(d, { up, step, nod, mug }) {
    const down = { colors: FEATHER, fur: 0.3 };
    const lift = step === 1 ? 3 : 0;
    const other = step === 2 ? 3 : 0;
    const leg = (x: number, raise: number, color: Color) => {
      line(d, x, -16, x - 2, -8 - raise, color);
      line(d, x - 2, -8 - raise, x, -1 - raise, color);
      line(d, x - 2, -raise, x + 4, -raise, color);
    };
    leg(-3, other, HORN[0]);
    leg(3, lift, HORN[1]);
    // A cloak of feathers, longest at the back.
    ball(d, -1, -24, 8, 7, down);
    shag(d, [-3, -23, 8, 6], 7, FEATHER, 31);
    ball(d, 0, -30 - up, 8, 6, down);
    shag(d, [0, -30 - up, 8, 5], 6, FEATHER, 37);
    const y = -36 - up + nod * 3;
    limb(d, [2, -32 - up, 4], [5, y, 4], down);
    ball(d, 6, y, 5, 4.6, down);
    for (let i = 0; i < 5; i++)
      line(d, 4 - i, y - 3 + i, -2 - i * 1.6, y - 7 + i * 2.6, FEATHER[i % 2 ? 1 : 3]);
    // His mug hangs from the beak, which does make it hard to drink from.
    if (mug) paintMug(d, 18, -20 - up + nod * 3);
    for (let k = 0; k <= 15; k++) {
      const wide = 4.4 * (1 - k / 16);
      for (let j = 0; j <= wide; j++)
        d.set(
          9 + k,
          y - 2 + k * 0.45 + (k * k) / 60 + j,
          HORN[j < 1 ? 3 : j > wide - 1.2 ? 0 : k < 3 ? 1 : 2],
        );
    }
  },
  eyes(d, { morning, shut, look, up, nod }) {
    if (shut) return;
    const y = -37 - up + nod * 3;
    const [bright, dim] = morning ? [BONE[3], HORN[2]] : [hex('#ffd0a0'), hex('#ff4b2b')];
    rect(d, 6, y - 1, 3, 3, dim);
    d.set(7 + look, y, morning ? EDGE : bright);
    for (const [i, j] of [
      [4, -3],
      [3, 1],
    ])
      rect(d, i, y + j, 2, 1, dim);
  },
};

const ALL: Record<string, Monster> = { spirit, boulder, stooped, bird };
export const MONSTERS: readonly string[] = Object.keys(ALL);

const SIZE = 76;
/** Outlines everything but the mug, which already has its own. */
function edge(d: Layer) {
  const before = d.data.slice();
  outline(d, EDGE);
  for (let i = 0; i < before.length; i++) {
    if (before[i] || !d.data[i]) continue;
    const near = [before[i - 1], before[i + 1], before[i - SIZE], before[i + SIZE]];
    if (!near.some((color) => color && color !== EDGE)) d.data[i] = 0;
  }
}
/** Every pixel turns into the dark, except the edge the moon catches and the bones. */
function darken(d: Layer) {
  const day = d.data.slice();
  for (let i = 0; i < day.length; i++) {
    const color = day[i];
    if (!color) continue;
    const bone = BONE.indexOf(color);
    const light = ((color & 255) + ((color >> 8) & 255) + ((color >> 16) & 255)) / 765;
    if (bone >= 0) d.data[i] = MOONLIT_BONE[bone];
    else d.data[i] = color === EDGE && !day[i - SIZE] ? MOONLIT : at(NIGHT, light * 1.5);
  }
}

const pictures = cached((key) => {
  const [name, ...flags] = key.split(' ');
  const [morning, up, step, nod, look, shut, mug, eyesOnly] = flags.map(Number);
  const pose = { morning: !!morning, up, step, nod, look, shut: !!shut, mug: !!mug } as Pose;
  const d = new Layer(SIZE, SIZE, SIZE / 2, SIZE - 4);
  if (!eyesOnly) {
    ALL[name].body(d, pose);
    edge(d);
    if (!morning) darken(d);
  }
  ALL[name].eyes(d, pose);
  return d;
});
const picture = (name: string, pose: Pose, eyesOnly = false) =>
  pictures(
    [
      name,
      +pose.morning,
      pose.up,
      pose.step,
      pose.nod,
      pose.look,
      +pose.shut,
      +pose.mug,
      +eyesOnly,
    ].join(' '),
  );

/** Each of them breathes, blinks and glances about in its own time. */
export function idle(name: string, t: number, morning: boolean): Pose {
  const own = MONSTERS.indexOf(name) * 1.7;
  const glance = hash(Math.floor((t + own) / 1.9), own * 10);
  return {
    morning,
    up: Math.sin(t * (morning ? 2.2 : 1.6) + own) > 0 ? 1 : 0,
    step: 0,
    nod: 0,
    look: glance < 0.25 ? -1 : glance < 0.5 ? 1 : 0,
    shut: (t + own) % (3.1 + own * 0.3) < 0.16,
    mug: false,
  };
}

/** Hides whatever stands behind the tent. Painted only to know its shape. */
let tent: Land | null = null;
function hidden(x: number, y: number) {
  if (!tent) paintTent((tent = new Land(110, 90, 0, 80)));
  return x >= 0 && x < 110 && y >= -80 && y < 10 && !tent.isSky(x, y);
}
/** \`solid\` is how far it has come out of the dark. */
function place(
  d: Layer,
  s: Layer,
  x: number,
  y: number,
  { flip, solid, behind }: { flip: boolean; solid: number; behind: boolean },
) {
  x = Math.round(x);
  y = Math.round(y) - s.oy;
  for (let j = 0; j < s.h; j++)
    for (let i = 0; i < s.w; i++) {
      const color = s.data[j * s.w + i];
      if (!color) continue;
      const px = x + (flip ? s.ox - i : i - s.ox);
      if (behind && hidden(px, y + j)) continue;
      if (solid < 1) d.blend(px, y + j, color, solid);
      else d.set(px, y + j, color);
    }
}

/** (x, y) is the ground between their feet. They face right unless flipped. */
export function stampPose(
  d: Layer,
  name: string,
  x: number,
  y: number,
  pose: Pose,
  flip: boolean,
  t: number,
) {
  stamp(d, picture(name, pose), x, y, { flip });
  if (!pose.mug) return;
  const [mx, my] = ALL[name].mug;
  drawSteam(d, Math.round(x) + (flip ? -mx : mx), Math.round(y) + my, t + mx);
}
export function stampMonster(
  d: Layer,
  name: string,
  x: number,
  y: number,
  options: { morning: boolean; t: number; flip?: boolean; mug?: boolean },
) {
  const { morning, t, flip = false, mug = false } = options;
  stampPose(d, name, x, y, { ...idle(name, t, morning), mug }, flip, t);
}

const GLOW = [
  ramp('#58c7e8', '#e9ffff'),
  ramp('#b9de35', '#ecff87'),
  ramp('#ff9d2e', '#ffe88a'),
  ramp('#ff4b2b', '#ffd0a0'),
];
/** Pairs of eyes, how big they are, and how dark it gets before they open. */
const WATCHERS: [x: number, y: number, size: 1 | 2, from: number][] = [
  [-66, -61, 1, -1],
  [-9, -53, 1, -1],
  [82, -78, 1, -1],
  [-82, -36, 2, 0.12],
  [13, -51, 1, 0.18],
  [66, -76, 1, 0.24],
  [-31, -56, 1, 0.3],
  [84, 12, 2, 0.4],
  [-85, 36, 2, 0.5],
  [-78, -68, 1, 0.55],
  [84, 40, 2, 0.65],
  [-86, 6, 2, 0.75],
  [27, -60, 1, 0.8],
];
/** Slanted, so that even the smallest ones look like eyes and not like fireflies. */
function drawEyes(d: Layer, x: number, y: number, size: 1 | 2, colors: Color[]) {
  for (const side of [-1, 1]) {
    if (size === 2) {
      line(d, x + side * 2, y + 1, x + side * 4, y + 1, colors[0]);
      line(d, x + side * 3, y, x + side * 5, y, colors[0]);
      d.set(x + side * 3, y, colors[1]);
      d.set(x + side * 5, y - 1, colors[0]);
    } else {
      d.set(x + side * 2, y, colors[1]);
      d.set(x + side * 3, y, colors[0]);
      d.set(x + side * 3, y - 1, colors[0]);
    }
  }
}
/** Once the fire is out, more of them come up from behind us. */
const FRONT: Spot[] = [
  [-62, 50],
  [-31, 58],
  [2, 63],
  [34, 58],
  [64, 51],
];

type Spot = [x: number, y: number];
/** Where each one first steps out, where it creeps to, and its place around the tent. */
const CAST: {
  name: string;
  /** How dark it gets before it steps out. */
  from: number;
  spots: [Spot, Spot, Spot];
  ring: Spot;
  flip?: boolean;
  behind?: boolean;
}[] = [
  {
    name: 'spirit',
    from: 0.3,
    spots: [
      [84, -52],
      [78, -44],
      [66, -34],
    ],
    ring: [58, -31],
    flip: true,
    behind: true,
  },
  {
    name: 'stooped',
    from: 0.55,
    spots: [
      [-72, -46],
      [-68, -42],
      [-60, -36],
    ],
    ring: [10, -8],
  },
  {
    name: 'bird',
    from: 0.42,
    spots: [
      [-66, -44],
      [-4, -42],
      [-1, -25],
    ],
    ring: [-32, 10],
  },
  {
    name: 'boulder',
    from: 0.7,
    spots: [
      [92, -14],
      [86, -8],
      [80, -2],
    ],
    ring: [75, -1],
    flip: true,
  },
];
const smooth = (x: number) => x * x * (3 - 2 * x);

/** The things in the forest. They show themselves as the fire dies. */
export function drawMonsters(
  d: Layer,
  { t, danger, caught, width }: { t: number; danger: number; caught: number | null; width: number },
) {
  const left = -d.ox;
  const right = left + width;
  WATCHERS.forEach(([x, y, size, from], i) => {
    if (danger <= from) return;
    // The spirit steps out here, and one face at a time is enough.
    if (danger > 0.3 && x > 60 && y < -70) return;
    // They keep still for a long time, then shut for a moment.
    const turn = t / (3 + hash(i, 61) * 3) + hash(i, 62);
    if (turn % 1 < (danger > 0 ? 0.05 : 0.3)) return;
    drawEyes(d, clamp(x, left + 7, right - 7), y, size, GLOW[i % 4]);
  });
  // Wide screens have more forest to hide in.
  for (let i = 0; i < 24; i++) {
    const x = (i % 2 ? 1 : -1) * (108 + i * 11 + hash(i, 63) * 8);
    if (danger <= hash(i, 64) || x < left + 7 || x > right - 7) continue;
    if ((t / (3 + hash(i, 65) * 3) + hash(i, 66)) % 1 < 0.05) continue;
    drawEyes(d, x, -62 + hash(i, 67) * 60, i % 3 ? 1 : 2, GLOW[i % 4]);
  }
  if (caught !== null)
    FRONT.forEach(([x, y], i) => {
      const near = smooth(clamp((caught - 0.3 - i * 0.15) / 2));
      if (!near || (t + i * 1.3) % 4 < 0.15) return;
      drawEyes(d, x * (1.5 - near * 0.5), y + (1 - near) * 30, 2, GLOW[(i * 3 + 1) % 4]);
    });
  for (const { name, from, spots, ring, flip = false, behind = false } of CAST) {
    if (danger <= from - 0.16) continue;
    const closer =
      smooth(clamp((danger - from - 0.1) / 0.1)) + smooth(clamp((danger - 0.84) / 0.1));
    const [a, b] = closer < 1 ? spots : [spots[1], spots[2]];
    const part = closer < 1 ? closer : closer - 1;
    let x = a[0] + (b[0] - a[0]) * part;
    let y = a[1] + (b[1] - a[1]) * part;
    const ringed = caught === null ? 0 : smooth(clamp(caught / 2.8));
    x = clamp(x + (ring[0] - x) * ringed, left + 14, right - 14);
    y += (ring[1] - y) * ringed;
    const moving =
      part > 0.05 && part < 0.95 ? closer * 6 : ringed > 0 && ringed < 1 ? caught! * 5 : -1;
    const pose = idle(name, t, false);
    if (moving >= 0) pose.step = Math.floor(moving) % 2 ? 1 : 2;
    const solid = Math.round(clamp((danger - from) / 0.06) * 3) / 3;
    place(d, picture(name, pose, solid === 0), x, y, { flip, solid: solid || 1, behind });
  }
}

const TILE = 128;
/** Noise that repeats, so the mist can drift over it cheaply. */
let field: Float32Array | null = null;
function getField() {
  if (field) return field;
  field = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) {
      const k = x / TILE;
      const one = (from: number) =>
        noise((x + from) * 0.055, y * 0.17) * 0.7 + noise((x + from) * 0.15, y * 0.4 + 50) * 0.3;
      field[y * TILE + x] = one(0) * (1 - k) + one(-TILE) * k;
    }
  return field;
}
const MIST = ramp('#26345a', '#3a4d78', '#566d98');
const CREST = hex('#9db4d6');
/** From back to front. `base` is the ground it lies on, and `drift` how fast it rolls inwards. */
const BANKS = [
  { base: -36, high: 19, drift: 0.8, amount: 0.26 },
  { base: -2, high: 23, drift: 1.1, amount: 0.3 },
  { base: 44, high: 28, drift: 1.5, amount: 0.34 },
];

/** How long the ragged tip of a bank is. */
const TIP = 30;

/**
 * Low banks of mist that slide in from both sides as the fire dies. Each bank keeps its shape and
 * waits off the screen, so it moves in instead of growing or appearing.
 */
export function drawMist(
  d: Layer,
  { t, danger, width }: { t: number; danger: number; width: number },
) {
  const tile = getField();
  const long = Math.round(width * 0.5);
  const shown = Math.round(long * danger);
  const above = new Uint8Array(shown);
  BANKS.forEach(({ base, high, drift, amount }, n) => {
    for (const side of [-1, 1]) {
      above.fill(0);
      const slide = TILE * 1000 - Math.floor(t * drift) + n * 47 + (side + 1) * 30;
      // Where the top and bottom of the bank bulge, so they aren't flat.
      const bumps = Array.from(
        { length: shown },
        (_, edge) => noise((edge + long - shown + slide) * 0.13, n * 7 + side) * 0.5,
      );
      for (let y = base - high; y <= base + 7; y++) {
        const low = y < base ? (y - base + high) / high : 1 - (y - base) / 8;
        const row = ((y + n * 31 + 256) & (TILE - 1)) * TILE;
        for (let edge = 0; edge < shown; edge++) {
          // Where this is in the bank, from its thick end off the screen to its tip.
          const along = edge + long - shown;
          // Thins out to nothing at its tip, top and bottom, or a thick patch there would be cut off.
          const thin =
            Math.max(0, 1 - (long - along) / TIP) + Math.max(0, 1 - (low - bumps[edge]) * 3);
          const thick =
            low * 0.5 -
            thin +
            (1 - along / long) * 0.45 +
            0.1 +
            (tile[row + ((along + slide) & (TILE - 1))] - 0.5) * 1.3;
          const band = thick > 0.86 ? 3 : thick > 0.66 ? 2 : thick > 0.46 ? 1 : 0;
          const lit = band > 1 && above[edge] < band;
          above[edge] = band;
          const x = (side < 0 ? edge : width - 1 - edge) - d.ox;
          if (!band || (n === 0 && hidden(x, y))) continue;
          d.blend(x, y, lit ? CREST : MIST[band - 1], amount * (lit ? 1.3 : 0.6 + band * 0.25));
        }
      }
    }
  });
}
