import type { Rarity } from '../../../shared/api';
import { ball, cached, Layer, limb, line, outline, ramp, rect } from './draw';
import { EDGE, FIRE } from './palette';

const BERRY = ramp('#2c3482', '#4753b0', '#7482ea', '#b9c2ff');
const LEAF = ramp('#2f5a33', '#5f9a3c', '#9cc95a');
const NUT = ramp('#7a4526', '#a9683a', '#d99a58', '#ffd097');
const CAP = ramp('#4a2c17', '#6f4524', '#96643a');
const SALMON = ramp('#b84f45', '#e8705f', '#ff8f7a', '#ffc4b2');
const BELLY = ramp('#ffe6da');
const POT = ramp('#7d3a1c', '#b05a2a', '#d8803e', '#f3ad68');
const HONEY = ramp('#d98a1c', '#ffc53d', '#ffe58f');

/** Every food is drawn on a square this big. */
const SIZE = 15;
const DRAW: Record<Rarity, (d: Layer) => void> = {
  common(d) {
    limb(d, [6, 3, 0.9], [9, 1, 1.2], { colors: LEAF });
    for (const [x, y] of [
      [4, 7],
      [10, 7],
      [7, 10],
    ]) {
      // A dark ring keeps them apart.
      ball(d, x, y, 4.1, 4.1, { colors: [EDGE] });
      ball(d, x, y, 3.2, 3.2, { colors: BERRY });
    }
  },
  uncommon(d) {
    ball(d, 7, 8.2, 3.6, 4.8, { colors: NUT });
    rect(d, 7, 13, 1, 1, NUT[0]);
    ball(d, 7, 5, 5, 2.6, { colors: CAP, fur: 0.7 });
    line(d, 7, 2, 8, 1, CAP[0]);
  },
  rare(d) {
    for (const y of [4, 10]) limb(d, [10, 7, 0.9], [13, y, 0.9], { colors: SALMON });
    limb(d, [6, 5, 1], [8, 3, 0.8], { colors: SALMON });
    ball(d, 5.6, 7.2, 5, 3.4, { colors: SALMON });
    line(d, 3, 9, 8, 9, BELLY[0]);
    rect(d, 3, 6, 1, 1, EDGE);
  },
  legendary(d) {
    ball(d, 7, 8, 5.4, 5.2, { colors: POT });
    rect(d, 3, 1, 9, 2, HONEY[1]);
    rect(d, 4, 1, 4, 1, HONEY[2]);
    // It runs down one side.
    rect(d, 3, 3, 8, 1, HONEY[0]);
    rect(d, 4, 3, 3, 4, HONEY[1]);
    rect(d, 4, 7, 2, 2, HONEY[1]);
    rect(d, 4, 3, 1, 4, HONEY[2]);
  },
};
/** What the bear gathers with each answer. */
export const foodPicture = cached((rarity) => {
  const d = new Layer(SIZE, SIZE);
  DRAW[rarity as Rarity](d);
  outline(d, EDGE);
  return d;
});

/** A little flame, bigger the rarer the answer. */
const FLAMES: Record<Rarity, number> = { common: 6, uncommon: 9, rare: 13, legendary: 17 };
export const flamePicture = cached((rarity) => {
  const tall = FLAMES[rarity as Rarity];
  const wide = Math.ceil(tall * 0.36);
  const d = new Layer(wide * 2 + 3, tall + 2, wide + 1, tall);
  // From the outside in, each one smaller and hotter.
  [1, 0.72, 0.4].forEach((size, i) => {
    const color = FIRE[3 - i];
    for (let up = 0; up < tall * size; up++) {
      const high = up / (tall * size);
      // Widest a quarter of the way up, then a tip that leans.
      const half = wide * size * (high < 0.25 ? 0.75 + high : (1 - high) / 0.75);
      const lean = high ** 2 * wide * 0.4;
      for (let x = Math.round(lean - half); x <= Math.round(lean + half); x++) d.set(x, -up, color);
    }
  });
  outline(d, EDGE);
  return d;
});
