import { hash, noise } from './draw';
import type { Land } from './land';
import { TENT } from './layout';
import { BARK, CANVAS, GRASS } from './palette';

const HIGH = 44;
/** Half the width of the front. */
const HALF = 20;
/** How far back it goes, and how much that lifts it. */
const DEEP = 27;
const LIFT = 9;

/** An old canvas tent, open at the front. The fire is to its left, and grass grows up its sides. */
export function paintTent(land: Land) {
  land.foot = TENT.y;
  const dot = (x: number, y: number, tone = CANVAS, step = 0) =>
    land.set(TENT.x + x, TENT.y + y, tone, step);
  // The roof runs back and to the right. Each column is one line of cloth, from ridge to ground.
  for (let x = 0; x <= HALF + DEEP; x++) {
    const back = Math.min(1, x / DEEP);
    const ridge = -HIGH - back * LIFT + Math.sin(back * Math.PI) * 2.5;
    const top = x <= DEEP ? ridge : ridge + (HIGH * 0.94 * (x - DEEP)) / HALF;
    const low = -1 - (Math.max(0, x - HALF) / DEEP) * LIFT;
    for (let y = Math.round(top); y <= low; y++) {
      const down = (y - ridge) / HIGH;
      // How far back this bit of cloth is, so the seams lean with the roof.
      const k = x - down * HALF * 0.9;
      const seam = Math.abs(((k + 40) % 12) - 6) < 0.6;
      const fold = noise(k * 0.28 + 3, y * 0.05) * 1.8;
      const edge = y - top < 1.2;
      dot(x, y, CANVAS, edge ? 3 : seam ? 0 : 0.7 + fold - down * 0.5);
    }
  }
  // The front: two flaps pulled back from a dark doorway.
  for (let v = 0; v <= HIGH; v++) {
    const half = HALF * (v / HIGH) ** 1.15;
    const door = v < 9 ? 0 : (v - 9) * 0.34 + Math.sin(v * 0.35) * 0.8;
    for (let i = -Math.round(half); i <= half; i++) {
      const y = -HIGH + v;
      if (Math.abs(i) < door) dot(i, y, BARK, 0);
      else if (Math.abs(i) < door + 1.6) dot(i, y, CANVAS, 4);
      else {
        const fold = Math.sin(i * 1.1 + v * 0.12) + noise(i * 0.4, v * 0.12) * 1.2;
        dot(i, y, CANVAS, Math.abs(i) > half - 1 ? 1 : 2.4 + fold * 0.8 - (i > 0 ? 0.8 : 0));
      }
    }
  }
  // A patch, poles and ropes.
  for (let y = 0; y < 7; y++)
    for (let x = 0; x < 8; x++)
      dot(18 + x, -26 + y - x * 0.25, CANVAS, x % 7 === 0 || y % 6 === 0 ? 4 : 0);
  for (let k = 0; k < 7; k++) {
    dot(-3 + k * 0.5, -HIGH - 6 + k, BARK, 3);
    dot(3 - k * 0.5, -HIGH - 6 + k, BARK, 2);
  }
  for (let k = 0; k <= 30; k++) {
    if (k % 6 > 4) continue;
    dot(-1 - k, -HIGH + 1 + k * 1.55, BARK, 3);
    dot(DEEP + k * 0.6, -HIGH - LIFT + k * 1.45, BARK, 2);
  }
  for (let k = 0; k < 5; k++) dot(-32 + k * 0.3, 1 - k, BARK, 3);
  for (let x = -HALF; x < HALF + DEEP; x++) {
    if (Math.abs(x) < 12) continue;
    const foot = -(Math.max(0, x - HALF) / DEEP) * LIFT;
    const high = hash(x, 77) * 5;
    for (let k = 0; k < high; k++) dot(x, foot - k, GRASS, k > high - 1 ? 2 : 1);
  }
  land.foot = null;
}
