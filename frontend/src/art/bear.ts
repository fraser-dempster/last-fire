import { cached, ell, hex, Layer, mix, rect, stamp, type Color, type StampOptions } from './draw';
import { TENT } from './layout';
import { DARK, INK, WHITE } from './palette';

export type Pose = 'watch' | 'look up' | 'run' | 'cheer';
export interface BearState {
  pose: Pose;
  t: number;
  /** firelight on him, 0 to 1 */
  fire: number;
  /** 0 to 1 */
  dawn: number;
  /** 0 to 1. He breathes faster when it gets dark. */
  danger: number;
  /** how toasted the marshmallow is, 0 to 2 */
  toast: number;
}

/** At night, and in the morning. */
const FUR = [
  ['#8a5134', '#653725', '#a86a40', '#d9a873'],
  ['#ad6a3a', '#824a2b', '#c98849', '#efc78d'],
];
const SCARF = [
  ['#cf3f45', '#93283a', '#ec6a5c'],
  ['#df4640', '#a82f38', '#f47f66'],
];
const RIM = ['#ffbe6a', '#e9ad68'];
/** How many steps the morning light on him comes up in. */
const DAWN_STEPS = 4;
const between = (pair: string[][], dawn: number) =>
  pair[0].map((night, i) => mix(hex(night), hex(pair[1][i]), dawn / DAWN_STEPS));

const STICK = [hex('#9a663c'), hex('#6b4128')];
const MARSHMALLOW = [
  [hex('#fff8ea'), hex('#e6cfae')],
  [hex('#f8dfae'), hex('#d9ab70')],
  [hex('#e0a45f'), hex('#a5683a')],
];
const CHEEK = hex('#e9857c');
const FRINGE = hex('#f6dfae');
const GLINT = hex('#fff0d0');

/** How many steps the end of his scarf flaps in. */
const FLAPS = 8;
/** Middle of his body and the soles of his feet, in the picture below. */
const MIDDLE = 17;
const FEET = 37;

function paintMarshmallow(d: Layer, breath: number, toast: number) {
  for (let i = 0; i < 13; i++)
    d.set(30 + i, 24 - breath - Math.round(i * 0.62), STICK[i % 4 === 3 ? 1 : 0]);
  const [sugar, crust] = MARSHMALLOW[toast];
  rect(d, 42, 12 - breath, 5, 7, INK);
  rect(d, 47, 13 - breath, 1, 5, INK);
  rect(d, 42, 13 - breath, 5, 5, sugar);
  rect(d, 42, 17 - breath, 5, 1, crust);
  rect(d, 46, 13 - breath, 1, 5, crust);
}

const picture = cached((key) => {
  const [pose, ...numbers] = key.split('|');
  const [breath, twitch, flap, toast, lit, dawn] = numbers.map(Number);
  const cheer = pose === 'cheer';
  const up = pose === 'look up' ? 1 : 0;
  const d = new Layer(70, 56, 12, 10);
  const [fur, dark, light, pale] = between(FUR, dawn);
  const [red, deep, bright] = between(SCARF, dawn);
  const hx = 1 - up;
  const hy = -breath - up;
  const dot = (x: number, y: number, color: Color) => d.set(x, y, color);

  // Far foot, body, near leg and tail
  ell(d, 27, 35, 4.6, 2.6, dark);
  dot(30, 34, pale);
  dot(31, 35, pale);
  ell(d, 16, 27 - breath * 0.5, 10.5, 9.5 + breath * 0.5, fur);
  for (let y = 18; y < 36; y++)
    for (let x = 4; x < 11; x++) if (d.get(x, y) && x < 8 + Math.sin(y * 0.5)) dot(x, y, dark);
  ell(d, 20, 25 - breath, 4.5, 5, light);
  ell(d, 18, 27 - breath, 5, 5, fur);
  ell(d, 14, 33, 8, 4.4, fur);
  for (const [x, y] of [
    [8, 30],
    [9, 29],
    [11, 28],
    [13, 28],
    [15, 28],
  ])
    dot(x, y, dark);
  ell(d, 20, 35, 4.4, 2, dark);
  ell(d, 10, 31, 4, 3.4, dark);
  rect(d, 9, 28, 3, 5, pale);
  rect(d, 8, 29, 5, 3, pale);
  dot(9, 29, GLINT);

  // Head
  const ear = (x: number, y: number, r: number) => {
    ell(d, x + hx, y + hy, r, r, fur);
    ell(d, x + hx + 0.6, y + hy + 0.7, r - 1.8, r - 1.8, dark);
  };
  ear(25, 4.6, 3);
  ell(d, 18 + hx, 12 + hy, 10, 8.6, fur);
  for (let y = 4; y < 22; y++)
    for (let x = 7; x < 13; x++)
      if (d.get(x + hx, y + hy) && x < 10.5 + Math.sin(y * 0.6) * 0.8) dot(x + hx, y + hy, dark);
  ell(d, 21 + hx, 8 + hy, 5, 3, light);
  ear(12 - twitch, 5 + twitch, 3.5);
  ell(d, 28 + hx, 12.5 + hy, 2.6, 2.4, pale);
  rect(d, 29 + hx, 10 + hy, 2, 2, INK);
  dot(29 + hx, 14 + hy, INK);
  if (cheer) {
    // Eyes squeezed shut with joy
    dot(24 + hx, 10 + hy, INK);
    rect(d, 25 + hx, 9 + hy, 2, 1, INK);
    dot(27 + hx, 10 + hy, INK);
  } else {
    rect(d, 25 + hx, 8 + hy, 2, 3, INK);
    dot(26 + hx, 8 + hy, WHITE);
  }
  rect(d, 24 + hx, 13 + hy, 2, 1, CHEEK);
  for (const [x, y] of [
    [14, 15],
    [18, 13],
    [16, 9],
    [20, 17],
  ]) {
    dot(x + hx, y + hy, dark);
    dot(x + 1 + hx, y + 1 + hy, dark);
  }

  // Scarf
  for (let x = 8; x <= 27; x++) {
    const y = 19 - breath + Math.round((1 - ((x - 17.5) / 9.5) ** 2) * 1.6);
    rect(d, x, y, 1, 3, red);
    dot(x, y, bright);
    if (x < 12 || x % 5 === 0) dot(x, y + 2, deep);
  }
  for (let i = 0; i < 9; i++) {
    const wave = Math.sin(i * 0.4 + (flap / FLAPS) * Math.PI * 2);
    const x = 15 + Math.round(wave * i * 0.12);
    rect(d, x, 22 - breath + i, 4, 1, i === 6 ? FRINGE : red);
    dot(x, 22 - breath + i, deep);
  }

  // Arms
  if (cheer)
    for (const [x, lean] of [
      [6, -1],
      [27, 1],
    ]) {
      for (let i = 0; i < 9; i++) ell(d, x + lean * i * 0.5, 24 - i * 1.6, 2.4, 2.2, fur);
      ell(d, x + lean * 4.5, 9, 2.6, 2.4, light);
    }
  else {
    ell(d, 24.5, 26 - breath, 4.6, 2.8, fur);
    rect(d, 22, 28 - breath, 6, 1, dark);
    ell(d, 28.5, 25 - breath, 2, 2, light);
  }

  // A warm edge on the side facing the fire, then a dark outline
  const drawn = new Layer(d.w, d.h, d.ox, d.oy, d.data.slice());
  const edge = mix(hex(RIM[0]), hex(RIM[1]), dawn / DAWN_STEPS);
  for (let y = -d.oy; y < d.h - d.oy; y++)
    for (let x = -d.ox; x < d.w - d.ox; x++) {
      const has = (i: number, j: number) => drawn.get(x + i, y + j) !== 0;
      if (!has(0, 0)) {
        if (has(1, 0) || has(-1, 0) || has(0, 1) || has(0, -1)) dot(x, y, INK);
      } else if (lit && y <= 33 && x >= 12 && drawn.get(x, y) !== INK)
        if (!has(1, 0) || (!has(0, -1) && x > 14)) dot(x, y, edge);
    }

  if (!cheer && pose !== 'run') paintMarshmallow(d, breath, toast);
  // Everyone else measures him from the ground under his middle.
  d.ox += MIDDLE;
  d.oy += FEET;
  return d;
});

/** (x, y) is the ground under him. He shrinks towards his feet as he gets further away. */
export function drawBear(
  d: Layer,
  x: number,
  y: number,
  { pose, t, fire, dawn, danger, toast }: BearState,
  options: StampOptions = {},
) {
  const breath = pose !== 'run' && Math.sin(t * (2.1 + danger * 4)) > 0 ? 1 : 0;
  const twitch = t % 5.3 < 0.18 || (t % 5.3 > 0.34 && t % 5.3 < 0.5) ? 1 : 0;
  const speed = pose === 'run' ? 9 : pose === 'cheer' ? 6 : 2.2;
  const flap = Math.floor(((t * speed) / (Math.PI * 2)) * FLAPS) % FLAPS;
  const lit = fire > 0.12 ? 1 : 0;
  const morning = Math.round(dawn * DAWN_STEPS);
  const s = picture([pose, breath, twitch, flap, toast, lit, morning].join('|'));
  const dim = Math.round(Math.max(0, 1 - fire * 1.8 - dawn) * 3) / 3;
  stamp(d, s, x, y, { tint: DARK, amount: dim * 0.42, ...options });
}

/** All that can be seen of him once he's in the tent. */
export function drawHidingBear(d: Layer, t: number) {
  if (t % 2.7 < 0.15) return;
  const x = TENT.x - 4 + (Math.floor(t * 12) % 2);
  for (const eye of [x, x + 6]) {
    rect(d, eye, TENT.y - 13, 3, 3, WHITE);
    rect(d, eye + 1, TENT.y - 12, 1, 2, INK);
  }
}
