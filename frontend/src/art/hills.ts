import { hash, noise } from './draw';
import type { Land } from './land';
import { HORIZON } from './layout';
import { MIDDLE, PEAK, WOODS } from './palette';

interface Peak {
  x: number;
  high: number;
  steep: number;
}
/** How far apart the mountains stand. */
const APART = 62;
/** The tallest stands to the right of the fire, across from the moon. */
const peakAt = (i: number): Peak => ({
  x: i * APART - 24 + hash(i, 91) * 30,
  high: i === 1 ? 64 : 24 + hash(i, 92) * 28,
  steep: 0.72 + hash(i, 93) * 0.35,
});

/** Mountains cut into two faces, one to the moon and one in shadow, with snow down the gullies. */
function paintPeaks(land: Land) {
  const first = Math.floor(land.left / APART) - 1;
  const peaks = Array.from({ length: Math.ceil(land.w / APART) + 4 }, (_, i) => peakAt(first + i));
  for (let x = land.left; x < land.right; x++) {
    const jag = Math.floor(noise(x * 0.32, 6) * 5);
    const height = (peak: Peak) => peak.high - Math.abs(x - peak.x) * peak.steep;
    const peak = peaks.reduce((best, next) => (height(next) > height(best) ? next : best));
    const top = Math.round(HORIZON - Math.max(6, height(peak) - jag));
    for (let y = top; y < HORIZON + 6; y++) {
      const down = y - (HORIZON - peak.high);
      // The edge between the faces zigzags on its way down.
      const edge = peak.x + (noise(down * 0.13, peak.x) - 0.35) * 15 + down * 0.14;
      const lit = x < edge;
      // Rock runs down and away from the edge in long slanted slabs.
      const slab = noise((x - edge) * 0.17 + (lit ? 1 : -1) * down * 0.13, down * 0.035 + peak.x);
      const snow = down < peak.high * (0.2 + slab * 0.55);
      const step = lit
        ? snow && slab > 0.3
          ? 4
          : slab > 0.56
            ? 2
            : 1
        : snow && slab > 0.62
          ? 3
          : 0;
      land.set(x, y, PEAK, step);
    }
  }
}

/** A long low hill, with a ragged edge of treetops. */
function paintHill(land: Land) {
  for (let x = land.left; x < land.right; x++) {
    const high = 9 + noise(x * 0.02 + 19, 19) * 19 + (hash(x >> 1, 23) > 0.5 ? 2 : 0);
    const top = Math.round(HORIZON + 4 - high);
    for (let y = top; y < HORIZON + 8; y++) {
      const band = noise(x * 0.04 + 7, y * 0.16);
      land.set(x, y, MIDDLE, y - top < 2 ? 2 : band > 0.58 ? 1 : 0);
    }
  }
}
/** A far line of pines. */
function paintWoods(land: Land) {
  for (let i = Math.floor(land.left / 4) - 2; i < land.right / 4 + 2; i++) {
    const x = i * 4 + Math.floor(hash(i, 21) * 3);
    const high = 5 + hash(i, 22) * 7 + noise(i * 0.1, 7) * 7;
    for (let k = 0; k < high + 8; k++) {
      const y = HORIZON + 4 - high + k;
      const half = k < high ? ((k % 4) * 0.5 + k * 0.16) | 0 : 4;
      for (let dx = -half; dx <= half; dx++)
        land.set(x + dx, y, WOODS, k % 4 === 3 ? 0 : dx > 0 && dx === half ? 2 : 1);
    }
  }
}
export function paintHills(land: Land) {
  land.foot = HORIZON - 60;
  paintPeaks(land);
  paintHill(land);
  paintWoods(land);
  land.foot = null;
}
