import { hash, noise } from './draw';
import type { Land } from './land';
import { shoreAt } from './lake';
import { DIRT, FLOWER, GRASS, STONE } from './palette';

/** About where the ground starts. */
const SHORE = -30;
/** How far out of the clearing a spot is. Below 1 is bare earth. */
const clearing = (x: number, y: number) =>
  Math.hypot(x / 58, (y - 2) / 18) + (noise(x * 0.09, y * 0.16) - 0.5) * 0.42;

function tuft(land: Land, x: number, y: number, high: number) {
  land.foot = y;
  for (const [dx, lean, share] of [
    [-2, -1, 0.6],
    [-1, 0, 1],
    [0, 1, 0.8],
    [1, 0, 0.5],
    [2, 1, 0.7],
  ])
    for (let k = 0; k <= high * share; k++)
      land.set(x + dx + (k > high * 0.5 ? lean : 0), y - k, GRASS, k > high * share - 1 ? 3 : 1);
  land.foot = null;
}

export function paintGround(land: Land) {
  for (let x = land.left; x < land.right; x++)
    for (let y = shoreAt(x); y < land.bottom; y++) {
      const out = clearing(x, y);
      // Patches get bigger nearer the bottom, as if they were closer.
      const near = 1 / (1 + Math.max(0, y - SHORE) * 0.012);
      const patch = noise(x * 0.07 * near + 9, y * 0.2 * near);
      if (out < 1) {
        const grit = hash(x >> 1, y);
        const packed = noise(x * 0.11 + 30, y * 0.3 + 8);
        land.set(
          x,
          y,
          DIRT,
          out > 0.93 ? 0 : grit > 0.995 ? 3 : grit < 0.005 ? 0 : packed > 0.66 ? 2 : 1,
        );
      } else {
        const blade = hash(x, y >> 1);
        land.set(x, y, GRASS, blade > 0.988 ? 3 : patch > 0.6 ? 2 : patch < 0.32 ? 0 : 1);
      }
    }
  const spots = Math.round((land.w * land.h) / 420);
  const placed = Array.from({ length: spots }, (_, i) => ({
    i,
    x: land.left + Math.floor(hash(i, 31) * land.w),
    y: SHORE + 3 + Math.floor(hash(i, 32) * (land.bottom - SHORE)),
  })).sort((a, b) => a.y - b.y);
  for (const { i, x, y } of placed) {
    if (y < shoreAt(x) + 3) continue;
    const out = clearing(x, y);
    const kind = hash(i, 33);
    if (out < 0.9) {
      if (kind > 0.8 && Math.hypot(x, y * 2) > 30) {
        land.set(x, y, STONE, 1);
        land.set(x + 1, y, STONE, 1);
        land.set(x, y - 1, STONE, 2);
        land.set(x + 1, y - 1, STONE, 3);
      }
      continue;
    }
    tuft(land, x, y, 2 + kind * 4 + Math.max(0, y) * 0.025);
    if (kind > 0.86 && out > 1.1) {
      land.foot = y;
      const high = 6 + Math.floor(hash(i, 34) * 3);
      for (const [dx, dy, step] of [
        [0, 0, 1],
        [1, 0, 0],
        [-1, 0, 0],
        [0, -1, 0],
        [0, 1, 0],
      ])
        land.set(x + dx, y - high + dy, FLOWER, step);
      land.foot = null;
    }
  }
}
