import {
  cached,
  ell,
  hash,
  hex,
  Layer,
  outline,
  ramp,
  rect,
  stamp,
  type StampOptions,
} from './draw';
import { INK } from './palette';
import { EDGE } from './palette';

const ENAMEL = ramp('#7d7488', '#b9aca6', '#e9dcc4', '#fff8e4');
const BLUE = ramp('#1c2f5c', '#2f5396');
const COFFEE = ramp('#2a130f', '#6b3a20');
const STEAM = ramp('#d9d3dc')[0];

/** Dark to bright enamel, then the blue rim, the coffee and the outline. */
const COLORS: Record<string, number> = {
  0: ENAMEL[0],
  1: ENAMEL[1],
  2: ENAMEL[2],
  3: ENAMEL[3],
  b: BLUE[0],
  B: BLUE[1],
  c: COFFEE[0],
  C: COFFEE[1],
  '#': EDGE,
};
/** Placed by hand: it's too small to come out right any other way. The last one is at his lips. */
const MUGS = [
  [
    '..########...',
    '.#bBBBBBBb#..',
    '.#BcccCCcB###',
    '.#bBBBBBBb#B#',
    '.#12222332#.#',
    '.#01222232#.#',
    '.#11222332#B#',
    '.#01222b32##.',
    '.#bBBBBBBb#..',
    '..########...',
  ],
  [
    '....####.....',
    '..##BBBB##...',
    '.#BBcccCCB###',
    '#bccccBBB2#B#',
    '#bBBBB2233#.#',
    '.#0122233#.#.',
    '.#1122232##..',
    '..#1222b3#...',
    '..#bBBBBB#...',
    '...######....',
  ],
  [
    '...######....',
    '.##222233##..',
    '#bB2222233B#.',
    '#Bc1222232B#.',
    '#Bc1122223B##',
    '#Bc012222BB.#',
    '#bB001122B#B#',
    '.#b#000###B#.',
    '..#.###..##..',
    '.............',
  ],
];

/** An enamel camping mug of coffee. (x, y) is the middle of its foot. */
export function paintMug(d: Layer, x: number, y: number, tilt = 0) {
  MUGS[tilt].forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = COLORS[row[i]];
      if (color) d.set(x + i - 5, y + j - 9, color);
    }
  });
}

/** Thin steam. Give it the same place as the mug. */
export function drawSteam(d: Layer, x: number, y: number, t: number) {
  for (let i = 0; i < 3; i++) {
    const turn = t * (0.42 + i * 0.07) + i * 0.37;
    const age = turn % 1;
    const start = (hash(i, Math.floor(turn)) - 0.5) * 5;
    const long = 3 + Math.round(hash(Math.floor(turn), i) * 2);
    for (let k = 0; k < long; k++) {
      const up = age * 13 + k;
      const sway = Math.sin(up * 0.55 + i * 2 + t) * (0.6 + up * 0.09);
      d.blend(x + start + sway, y - 11 - up, STEAM, 0.6 * (1 - age) * Math.min(1, age * 6));
    }
  }
}

const COCOA_STEAM = hex('#c9c8d4');
const stump = cached(() => {
  const d = new Layer(26, 26, 9, 12);
  // A stump for a table
  ell(d, 4, 8, 9, 4, hex('#b87a48'));
  rect(d, -5, 8, 18, 5, hex('#7d4a2c'));
  rect(d, -5, 8, 4, 5, hex('#5f3622'));
  ell(d, 4, 6, 9, 4, hex('#e8b878'));
  ell(d, 4, 6, 6, 2.5, hex('#cf9a5c'));
  ell(d, 4, 6, 3, 1.2, hex('#e8b878'));
  outline(d, INK);
  const mug = new Layer(26, 26, 9, 12);
  const [teal, shade] = [hex('#3fa3a0'), hex('#2b7d82')];
  rect(mug, 1, 0, 6, 6, teal);
  rect(mug, 1, 0, 6, 1, hex('#f2f7ec'));
  rect(mug, 5, 1, 2, 5, shade);
  rect(mug, 7, 1, 2, 1, teal);
  rect(mug, 8, 2, 1, 2, teal);
  rect(mug, 7, 4, 2, 1, teal);
  outline(mug, INK);
  stamp(d, mug, 0, 0);
  d.oy += 13;
  return d;
});

/** The bear's cocoa. (x, y) is the foot of the stump it stands on. */
export function drawMug(d: Layer, x: number, y: number, t: number, options?: StampOptions) {
  stamp(d, stump(''), x, y, options);
  for (let i = 0; i < 6; i++)
    if ((i + Math.floor(t * 4)) % 4)
      d.set(x + 4 + Math.round(Math.sin(i * 0.8 + t * 2) * 1.2), y - 16 - i, COCOA_STEAM);
}
