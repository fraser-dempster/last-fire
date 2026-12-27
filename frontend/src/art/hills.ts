import { hash, noise } from './draw';
import type { Land } from './land';
import { HORIZON } from './layout';
import { FAR, MIDDLE, WOODS, type Tone } from './palette';

function paintRidge(
  land: Land,
  tone: Tone,
  foot: number,
  high: number,
  rough: number,
  seed: number,
) {
  const top = (x: number) =>
    foot -
    high * (0.35 + 0.65 * noise(x * rough + seed, seed)) -
    noise(x * rough * 5 + seed, 3) * high * 0.18;
  for (let x = land.left; x < land.right; x++) {
    const start = Math.round(top(x));
    const slope = top(x + 2) - top(x - 2);
    for (let y = start; y < HORIZON + 16; y++) {
      // Light catches the crest and runs down the slopes that face the moon.
      const deep = y - start;
      const vein = noise(x * 0.22 + deep * 0.18 + seed, y * 0.07) * 14;
      land.set(x, y, tone, deep < 1 ? 2 : slope < 0 && deep < vein ? 1 : 0, false);
    }
  }
}
/** A far line of pines. */
function paintWoods(land: Land) {
  for (let i = Math.floor(land.left / 5) - 2; i < land.right / 5 + 2; i++) {
    const x = i * 5 + Math.floor(hash(i, 21) * 4);
    const high = 11 + hash(i, 22) * 13 + noise(i * 0.12, 7) * 8;
    for (let k = 0; k < high + 14; k++) {
      const y = HORIZON + 4 - high + k;
      const half = k < high ? ((k % 5) * 0.55 + k * 0.17) | 0 : 6;
      for (let dx = -half; dx <= half; dx++)
        land.set(x + dx, y, WOODS, k % 5 === 4 ? 0 : dx > 0 && dx === half ? 2 : 1);
    }
  }
}
export function paintHills(land: Land) {
  land.foot = HORIZON - 60;
  paintRidge(land, FAR, HORIZON, 48, 0.017, 4);
  paintRidge(land, MIDDLE, HORIZON + 4, 32, 0.026, 19);
  paintWoods(land);
  land.foot = null;
}
