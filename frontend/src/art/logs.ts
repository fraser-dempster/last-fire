import {
  ball,
  cached,
  hash,
  Layer,
  limb,
  line,
  outline,
  ramp,
  stamp,
  type StampOptions,
} from './draw';
import { PILE } from './layout';
import { EDGE } from './palette';

/** Fresh wood, dark to bright. */
const WOOD = ramp('#7a4628', '#a86b3a', '#d39a5a', '#f0c684', '#ffe6b4');
const BARK = ramp('#24140f', '#3f2417', '#623a22', '#8a5530', '#b87c42');
const STEEL = ramp('#2b3040', '#4d566b', '#8290a6', '#c3cfdc', '#f4f8fb');

/** The head of the axe, as steps of STEEL. */
const BLADE = [
  '  322   ',
  '  32211 ',
  '  32211 ',
  '  32211 ',
  ' 432211 ',
  ' 4322211',
  '43322221',
  '44333222',
  ' 444433 ',
];

/** A cut log in the stack, seen from the end, with a bit of its top running back. */
function cut(d: Layer, x: number, y: number, r: number, seed: number) {
  const s = new Layer(d.w, d.h, d.ox, d.oy);
  limb(s, [x, y, r], [x + 3, y - 2, r], { colors: BARK, light: [-0.5, -0.75, 0.3], fur: 0.4 });
  ball(s, x, y, r, r, { colors: [BARK[2]] });
  const wedge = seed % 3 === 1;
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      const out = Math.hypot(i - 0.3, j) / (r - 0.7);
      if (out > 1) continue;
      const ring = Math.floor(out * 3.2);
      // The fire is to the left, so that side of the wood is brighter.
      const lit = i < 0 ? 1 : 0;
      s.set(x + i, y + j, WOOD[(ring === 1 ? 1 : 2) + lit]);
    }
  // A split runs out from the heart of some of them.
  if (wedge) line(s, x, y, x + 1, y + r - 1, WOOD[0]);
  else s.set(x, y, WOOD[0]);
  outline(s, EDGE);
  stamp(d, s, 0, 0);
}
const pile = cached(() => {
  const d = new Layer(50, 40, 25, 34);
  // The stack: three, then two, then one, from the back of the ground up.
  const logs: [x: number, y: number, r: number][] = [
    [-16, -4, 3.6],
    [-8.5, -4, 3.8],
    [-1, -4, 3.5],
    [-12, -10.5, 3.7],
    [-4.5, -10.5, 3.4],
    [-8.5, -16.5, 3.4],
  ];
  logs.forEach(([x, y, r], i) => cut(d, Math.round(x), Math.round(y), r, i));

  const stump = new Layer(50, 40, 25, 34);
  for (let y = -8; y <= 0; y++)
    for (let x = 6; x <= 18; x++) {
      const across = (x - 12) / (6 + (y > -2 ? 0.8 : 0));
      if (Math.abs(across) > 1 || y > Math.sqrt(1 - across * across) * 1.5 - 1) continue;
      const groove = hash(x, (y + 20) >> 2) > 0.65 ? 1 : 0;
      stump.set(x, y, BARK[Math.max(0, Math.round(2.4 - across * 1.7) - groove)]);
    }
  ball(stump, 12, -9, 6, 2.5, { colors: [WOOD[3]] });
  ball(stump, 12, -9, 4, 1.5, { colors: [WOOD[1]] });
  ball(stump, 12, -9, 2.6, 0.9, { colors: [WOOD[2]] });
  outline(stump, EDGE);
  stamp(d, stump, 0, 0);

  const axe = new Layer(50, 40, 25, 34);
  // The handle leans away to the right, and the edge of the blade is buried in the wood.
  for (let k = 0; k <= 12; k++) {
    axe.set(12 + k, -16 - Math.floor(k * 0.7), WOOD[k > 10 ? 2 : 3]);
    axe.set(12 + k, -15 - Math.floor(k * 0.7), WOOD[1]);
  }
  BLADE.forEach((row, y) =>
    [...row].forEach((step, x) => {
      if (step !== ' ') axe.set(7 + x, -18 + y, STEEL[Number(step)]);
    }),
  );
  outline(axe, EDGE);
  // No outline under the blade: it's in the wood, not on it.
  for (let x = 6; x <= 15; x++) axe.set(x, -9, x < 7 || x > 14 ? 0 : WOOD[0]);
  stamp(d, axe, 0, 0);
  return d;
});
/** Firewood for the night, and the axe that cut it. */
export const drawPile = (d: Layer, options?: StampOptions) =>
  stamp(d, pile(''), PILE.x, PILE.y, options);
