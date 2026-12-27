import { hash, noise } from './draw';
import type { Land } from './land';
import { HORIZON, TENT } from './layout';
import { BARK, GRASS, PINE, STONE } from './palette';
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

function paintBoulder(land: Land, x: number, foot: number, rx: number, ry: number) {
  land.foot = foot;
  const side = x < 0 ? 1 : -1;
  for (let j = -ry; j <= 0; j++)
    for (let i = -rx; i <= rx; i++) {
      const lump = noise(i * 0.3 + x, j * 0.3) * 0.3;
      if ((i / rx) ** 2 + (j / ry) ** 2 > 1 - lump) continue;
      const moss = j < -ry * 0.86 + noise(i * 0.4, x) * 2;
      const step = 1.5 + (i * side) / rx - (j / ry) * 1.1 - 0.4 + (lump - 0.15) * 5;
      if (moss) land.set(x + i, foot + j, GRASS, 2);
      else land.set(x + i, foot + j, STONE, step);
    }
  land.foot = null;
}

function paintBush(land: Land, x: number, foot: number, size: number) {
  land.foot = foot;
  const side = x < 0 ? 1 : -1;
  for (let i = -size; i <= size; i++) {
    const high = size * 0.75 * Math.sqrt(1 - (i / (size + 1)) ** 2) + noise(i * 0.5, x) * 3;
    for (let k = 0; k < high; k++) {
      const leaf = noise(i * 0.55 + x, k * 0.55);
      const step = 1.2 + (k / high) * 1.8 + ((i * side) / size) * 0.8 + (leaf - 0.5) * 2.6;
      land.set(x + i, foot - k, PINE, Math.max(0, step));
    }
  }
  land.foot = null;
}

/** Whether a tree would stick out from behind the tent, as if the tent were stuck onto it. */
const behindTent = (x: number, foot: number, wide: number) =>
  foot <= TENT.y && x + wide > TENT.x - 22 && x - wide < TENT.x + 47;

/** The forest closes in on both sides, however wide the screen is. The tent stands in a gap in it. */
export function paintTrees(land: Land) {
  const things: { y: number; paint(): void }[] = [];
  things.push({ y: TENT.y, paint: () => paintTent(land) });
  const pine = (x: number, y: number, high: number, wide: number) =>
    behindTent(x, y, wide) ||
    things.push({ y, paint: () => paintPine(land, x, y, high, wide, Math.abs(x) + y + 200) });
  for (const side of [-1, 1]) {
    const edge = side < 0 ? -land.left : land.right;
    // Narrow screens still get trees at both sides.
    const inner = Math.min(88, edge - 14);
    for (
      let i = 0, x = inner * (side < 0 ? 0.86 : 0.62);
      x < edge + 40;
      i++, x += 13 + hash(i, side + 41) * 9
    )
      pine(
        side * Math.round(x),
        HORIZON + 13 + Math.floor(hash(i, side + 42) * 7),
        58 + hash(i, side + 43) * 26,
        12,
      );
    for (let i = 0, x = inner; x < edge + 50; i++, x += 25 + hash(i, side + 45) * 14)
      pine(
        side * Math.round(x + 4),
        HORIZON + 30 + Math.floor(hash(i, side + 46) * 12),
        104 + hash(i, side + 47) * 40,
        21,
      );
    for (let i = 0, x = inner + 20; x < edge + 60; i++, x += 44 + hash(i, side + 48) * 26) {
      pine(
        side * Math.round(x),
        4 + Math.floor(hash(i, side + 49) * 18),
        150 + hash(i, side + 50) * 40,
        29,
      );
      const bush = side * Math.round(x - 14);
      things.push({ y: 14, paint: () => paintBush(land, bush, 14 + i * 3, 9) });
    }
    const rock = side * Math.round(inner * 0.94);
    things.push({
      y: side < 0 ? 40 : -20,
      paint: () =>
        paintBoulder(land, rock, side < 0 ? 40 : -20, side < 0 ? 12 : 9, side < 0 ? 9 : 7),
    });
  }
  things.sort((a, b) => a.y - b.y).forEach((thing) => thing.paint());
}
