import {
  cached,
  ell,
  hex,
  Layer,
  mix,
  outline,
  rect,
  stamp,
  type Color,
  type StampOptions,
} from './draw';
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
/** Middle of his body and the soles of his feet, in the pictures below. */
const MIDDLE = 17;
const FEET = 37;

interface Look {
  pose: Pose;
  breath: number;
  blink: number;
  twitch: number;
  flap: number;
  fur: Color[];
  scarf: Color[];
}
const scarfEnd = (d: Layer, x: number, y: number, long: number, { flap, scarf }: Look) => {
  for (let i = 0; i < long; i++) {
    const wave = Math.sin(i * 0.4 + (flap / FLAPS) * Math.PI * 2);
    const left = x + Math.round(wave * i * 0.12);
    rect(d, left, y + i, 4, 1, i === long - 3 ? FRINGE : scarf[0]);
    d.set(left, y + i, scarf[1]);
  }
};
const dots = (d: Layer, places: number[][], color: Color) => {
  for (const [x, y] of places) d.set(x, y, color);
};

/** Turned towards us, and a little towards the fire on his right. */
function paintFront(d: Layer, look: Look) {
  const { pose, breath, blink, twitch } = look;
  const [fur, dark, light, pale] = look.fur;
  const [red, deep, bright] = look.scarf;
  const cheer = pose === 'cheer';
  const up = pose === 'look up' ? 1 : 0;

  // Body, with his side turned away from the fire in the shade
  const by = -breath;
  ell(d, 17, 26 + by * 0.5, 10.5, 9 - by * 0.5, fur);
  for (let y = 16; y < 36; y++)
    for (let x = 5; x < 11; x++) if (d.get(x, y) && x < 8.5 + Math.sin(y * 0.6)) d.set(x, y, dark);
  ell(d, 19, 27 + by * 0.5, 6.5, 6, light);

  // Legs: knees towards us when he sits, straight when he stands
  for (const [x, sole] of [
    [9, 9],
    [25, 26],
  ]) {
    ell(d, x, cheer ? 32 : 31, 4.6, cheer ? 4.5 : 3.6, fur);
    if (cheer) {
      ell(d, sole, 36, 4.4, 1.8, dark);
      continue;
    }
    ell(d, sole, 35, 4, 3.2, dark);
    ell(d, sole, 35.6, 1.8, 1.4, pale);
    dots(
      d,
      [
        [sole - 2, 33],
        [sole, 32],
        [sole + 2, 33],
      ],
      pale,
    );
  }

  // Head
  const hx = up;
  const hy = -breath - up;
  const ear = (x: number, y: number, r: number) => {
    ell(d, x + hx, y + hy, r, r, fur);
    ell(d, x + hx + 0.4, y + hy + 0.7, r - 1.8, r - 1.8, dark);
  };
  ear(9 - twitch, 4.6 + twitch, 3.4);
  ear(26, 4.4, 3.2);
  ell(d, 18 + hx, 11.5 + hy, 10.4, 8.4, fur);
  for (let y = 4; y < 21; y++)
    for (let x = 6; x < 12; x++)
      if (d.get(x + hx, y + hy) && x < 9.5 + Math.sin(y * 0.6) * 0.8) d.set(x + hx, y + hy, dark);
  ell(d, 20 + hx, 6.6 + hy, 5, 2.4, light);
  ell(d, 21.5 + hx, 15 + hy, 4.6, 3.2, pale);
  rect(d, 21 + hx, 12 + hy, 3, 2, INK);
  d.set(21 + hx, 12 + hy, GLINT);
  dots(
    d,
    [
      [22, 14],
      [20, 15],
      [24, 15],
      [21, 16],
      [22, 16],
      [23, 16],
    ].map(([x, y]) => [x + hx, y + hy]),
    INK,
  );
  for (const x of [14, 24]) {
    if (cheer) {
      // Eyes squeezed shut with joy
      dots(
        d,
        [
          [x - 1, 11],
          [x, 10],
          [x + 1, 10],
          [x + 2, 11],
        ].map(([a, b]) => [a + hx, b + hy]),
        INK,
      );
    } else if (blink) rect(d, x + hx, 11 + hy, 2, 1, INK);
    else {
      rect(d, x + hx, 9 + hy, 2, 3, INK);
      d.set(x + 1 + hx, 9 + hy, WHITE);
    }
  }
  rect(d, 12 + hx, 13 + hy, 3, 1, CHEEK);
  rect(d, 26 + hx, 13 + hy, 2, 1, CHEEK);

  // Scarf
  for (let x = 8; x <= 27; x++) {
    const y = 18 + by + Math.round((1 - ((x - 17.5) / 9.5) ** 2) * 2);
    rect(d, x, y, 1, 3, red);
    d.set(x, y, bright);
    if (x < 12 || x % 5 === 0) d.set(x, y + 2, deep);
  }
  scarfEnd(d, 12, 22 + by, 8, look);

  // Arms
  if (cheer)
    for (const [x, lean] of [
      [6, -1],
      [28, 1],
    ]) {
      for (let i = 0; i < 9; i++) ell(d, x + lean * i * 0.5, 24 - i * 1.6, 2.4, 2.2, fur);
      ell(d, x + lean * 4.5, 9, 2.6, 2.4, light);
    }
  else {
    ell(d, 7.5, 25.5 + by, 2.8, 4, dark);
    ell(d, 9, 29 + by, 2.6, 2, fur);
    ell(d, 26, 25 + by, 3.6, 2.8, fur);
    rect(d, 23, 27 + by, 6, 1, dark);
    ell(d, 29.5, 24.5 + by, 2.2, 2, light);
  }
}

/** From the side, for when he runs. */
function paintSide(d: Layer, look: Look) {
  const [fur, dark, light, pale] = look.fur;
  const [red, deep, bright] = look.scarf;
  const { twitch } = look;
  // Far foot, body, near leg and tail
  ell(d, 27, 35, 4.6, 2.6, dark);
  dots(
    d,
    [
      [30, 34],
      [31, 35],
    ],
    pale,
  );
  ell(d, 16, 27, 10.5, 9.5, fur);
  for (let y = 18; y < 36; y++)
    for (let x = 4; x < 11; x++) if (d.get(x, y) && x < 8 + Math.sin(y * 0.5)) d.set(x, y, dark);
  ell(d, 20, 25, 4.5, 5, light);
  ell(d, 18, 27, 5, 5, fur);
  ell(d, 14, 33, 8, 4.4, fur);
  dots(
    d,
    [
      [8, 30],
      [9, 29],
      [11, 28],
      [13, 28],
      [15, 28],
    ],
    dark,
  );
  ell(d, 20, 35, 4.4, 2, dark);
  ell(d, 10, 31, 4, 3.4, dark);
  rect(d, 9, 28, 3, 5, pale);
  rect(d, 8, 29, 5, 3, pale);
  d.set(9, 29, GLINT);
  // Head
  const ear = (x: number, y: number, r: number) => {
    ell(d, x, y, r, r, fur);
    ell(d, x + 0.6, y + 0.7, r - 1.8, r - 1.8, dark);
  };
  ear(26, 4.6, 3);
  ell(d, 19, 12, 10, 8.6, fur);
  for (let y = 4; y < 22; y++)
    for (let x = 8; x < 14; x++)
      if (d.get(x, y) && x < 11.5 + Math.sin(y * 0.6) * 0.8) d.set(x, y, dark);
  ell(d, 22, 8, 5, 3, light);
  ear(13 - twitch, 5 + twitch, 3.5);
  ell(d, 29, 12.5, 2.6, 2.4, pale);
  rect(d, 30, 10, 2, 2, INK);
  d.set(30, 14, INK);
  rect(d, 26, 8, 2, 3, INK);
  d.set(27, 8, WHITE);
  rect(d, 25, 13, 2, 1, CHEEK);
  // Scarf and arm
  for (let x = 8; x <= 27; x++) {
    const y = 19 + Math.round((1 - ((x - 17.5) / 9.5) ** 2) * 1.6);
    rect(d, x, y, 1, 3, red);
    d.set(x, y, bright);
    if (x < 12 || x % 5 === 0) d.set(x, y + 2, deep);
  }
  scarfEnd(d, 15, 22, 9, look);
  ell(d, 24.5, 26, 4.6, 2.8, fur);
  rect(d, 22, 28, 6, 1, dark);
  ell(d, 28.5, 25, 2, 2, light);
}

/** A warm edge on the side facing the fire, then a dark outline. */
function finish(d: Layer, lit: boolean, dawn: number) {
  const drawn = new Layer(d.w, d.h, d.ox, d.oy, d.data.slice());
  const edge = mix(hex(RIM[0]), hex(RIM[1]), dawn / DAWN_STEPS);
  for (let y = -d.oy; y < d.h - d.oy; y++)
    for (let x = -d.ox; x < d.w - d.ox; x++) {
      const has = (i: number, j: number) => drawn.get(x + i, y + j) !== 0;
      if (!has(0, 0)) {
        if (has(1, 0) || has(-1, 0) || has(0, 1) || has(0, -1)) d.set(x, y, INK);
      } else if (lit && y <= 33 && x >= 12 && drawn.get(x, y) !== INK)
        if (!has(1, 0) || (!has(0, -1) && x > 14)) d.set(x, y, edge);
    }
}

/** Held down towards the fire, in front of him. */
function paintMarshmallow(d: Layer, breath: number, toast: number) {
  for (let i = 0; i < 11; i++)
    d.set(32 + i, 24 - breath + Math.round(i * 0.7), STICK[i % 4 === 3 ? 1 : 0]);
  const [x, y] = [42, 31 - breath];
  const [sugar, crust] = MARSHMALLOW[toast];
  rect(d, x, y - 1, 5, 7, INK);
  rect(d, x - 1, y, 7, 5, INK);
  rect(d, x, y, 5, 5, sugar);
  rect(d, x, y + 4, 5, 1, crust);
  rect(d, x + 4, y, 1, 5, crust);
}

const picture = cached((key) => {
  const [name, ...numbers] = key.split('|');
  const [breath, blink, twitch, flap, toast, lit, dawn] = numbers.map(Number);
  const pose = name as Pose;
  const d = new Layer(70, 56, 12, 10);
  const look = {
    pose,
    breath,
    blink,
    twitch,
    flap,
    fur: between(FUR, dawn),
    scarf: between(SCARF, dawn),
  };
  if (pose === 'run') paintSide(d, look);
  else paintFront(d, look);
  finish(d, lit > 0, dawn);
  if (pose === 'watch' || pose === 'look up') paintMarshmallow(d, breath, toast);
  // Everyone else measures him from the ground under his middle.
  d.ox += MIDDLE;
  d.oy += FEET;
  return d;
});

const WOOD = [hex('#7d4a2c'), hex('#5f3622'), hex('#9a633c')];
const RINGS = [hex('#e8b878'), hex('#cf9a5c')];
const seat = cached(() => {
  const d = new Layer(50, 20, 25, 16);
  rect(d, -20, -9, 33, 8, WOOD[0]);
  rect(d, -20, -9, 33, 2, WOOD[2]);
  rect(d, -20, -3, 33, 2, WOOD[1]);
  for (const [x, y, w] of [
    [-16, -6, 5],
    [-6, -5, 3],
    [8, -6, 4],
  ])
    rect(d, x, y, w, 1, WOOD[1]);
  ell(d, -20, -5, 1.6, 3.6, WOOD[1]);
  ell(d, 13, -5, 3, 3.8, RINGS[0]);
  ell(d, 13, -5, 1.6, 2.2, RINGS[1]);
  d.set(13, -5, RINGS[0]);
  outline(d, INK);
  return d;
});

/** The log he sits on. (x, y) is the same place as the bear's. */
export const drawSeat = (d: Layer, x: number, y: number, options?: StampOptions) =>
  stamp(d, seat(''), x, y, options);

/** (x, y) is the ground under him. He shrinks towards his feet as he gets further away. */
export function drawBear(
  d: Layer,
  x: number,
  y: number,
  { pose, t, fire, dawn, danger, toast }: BearState,
  options: StampOptions = {},
) {
  const breath = pose !== 'run' && Math.sin(t * (2.1 + danger * 4)) > 0 ? 1 : 0;
  const blink = t % 3.7 < 0.15 ? 1 : 0;
  const twitch = t % 5.3 < 0.18 || (t % 5.3 > 0.34 && t % 5.3 < 0.5) ? 1 : 0;
  const speed = pose === 'run' ? 9 : pose === 'cheer' ? 6 : 2.2;
  const flap = Math.floor(((t * speed) / (Math.PI * 2)) * FLAPS) % FLAPS;
  const lit = fire > 0.12 ? 1 : 0;
  const morning = Math.round(dawn * DAWN_STEPS);
  const s = picture([pose, breath, blink, twitch, flap, toast, lit, morning].join('|'));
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
