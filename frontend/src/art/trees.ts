import { clamp, hash, noise } from './draw';
import type { Land } from './land';
import { TENT } from './layout';
import { BARK, PINE } from './palette';
import { paintTent } from './tent';

/** A pine built from drooping rows of boughs, bright on the side that faces the fire. */
function paintPine(land: Land, x: number, foot: number, high: number, wide: number, seed: number) {
  land.foot = foot;
  const side = x < 0 ? 1 : -1;
  const trunk = Math.max(2, Math.round(high / 26));
  for (let y = foot - high * 0.3; y <= foot + 1; y++)
    for (let i = -trunk; i <= trunk + (y > foot - 2 ? 1 : 0); i++) {
      const groove = noise(i * 0.9 + seed, y * 0.2) * 1.4;
      land.set(x + i, y, BARK, 1 + (i * side) / trunk + groove);
    }
  const rows = Math.round(high / 13);
  for (let r = 0; r < rows; r++) {
    // Lower boughs first, so each row hangs over the one below.
    const up = r / rows;
    const reach = wide * (1 - up) ** 0.85 * (0.86 + hash(r, seed) * 0.28) + 3;
    const tall = (high / rows) * 1.75;
    const top = foot - high * 0.13 - (r + 1) * ((high * 0.87) / rows) - tall * 0.35;
    for (let i = Math.floor(-reach); i <= reach; i++) {
      const out = Math.abs(i) / reach;
      const droop = out ** 1.3 * tall * 0.62;
      const tip = hash(i >> 1, seed + r * 7) * 4 + noise(i * 0.5, r + seed) * 3;
      const start = top + droop - (1 - out) * 3;
      const end = top + tall * (0.62 + 0.38 * (1 - out)) + droop * 0.35 - tip;
      for (let y = Math.round(start); y < end; y++) {
        const down = (y - start) / Math.max(1, end - start);
        // Needles hang in clumps that lean out from the trunk.
        const clump = noise(i * 0.36 - y * Math.sign(i) * 0.22 + seed, y * 0.3 + r * 5);
        const facing = (i * side) / reach;
        let step = 2.5 + facing * 1.1 - down * 2.4 + (clump - 0.5) * 2.4;
        if (y - start < 1) step += 0.9;
        land.set(x + i, y, PINE, Math.max(0, step));
      }
    }
  }
  land.foot = null;
}

/** Whether a tree would stick out from behind the tent, as if the tent were stuck onto it. */
const behindTent = (x: number, foot: number, wide: number) =>
  foot <= TENT.y && x + wide > TENT.x - 22 && x - wide < TENT.x + 47;

/** One pine on each side of the camp, however wide the screen is. They frame the lake. */
const NEAR_CAMP = [
  { x: -87, y: -19, high: 62, wide: 12 },
  { x: 106, y: -21, high: 70, wide: 13 },
];

/** The forest stands at the edges of the screen, tallest at the very edge, and leaves the lake open. */
export function paintTrees(land: Land) {
  const things: { y: number; paint(): void }[] = [];
  things.push({ y: TENT.y, paint: () => paintTent(land) });
  const pine = (x: number, y: number, high: number, wide: number) =>
    behindTent(x, y, wide) ||
    things.push({ y, paint: () => paintPine(land, x, y, high, wide, Math.abs(x) + y + 200) });
  for (const { x, y, high, wide } of NEAR_CAMP) pine(x, y, high, wide);
  for (const side of [-1, 1]) {
    const edge = side < 0 ? -land.left : land.right;
    // Narrow screens still get trees at both sides.
    const from = edge < 130 ? edge - 12 : edge * 0.72;
    for (let i = 0, x = from; x < edge + 40; i++, x += 19 + hash(i, side + 41) * 12) {
      const tall = clamp((x - from) / 70);
      pine(
        side * Math.round(x),
        -20 + Math.floor(hash(i, side + 42) * 8),
        66 + tall * 44 + hash(i, side + 43) * 26,
        14 + tall * 6,
      );
    }
    for (let i = 0, x = edge - 4; x < edge + 50; i++, x += 40)
      pine(side * Math.round(x), 8 + i * 6, 128 + hash(i, side + 50) * 30, 24);
  }
  things.sort((a, b) => a.y - b.y).forEach((thing) => thing.paint());
}
