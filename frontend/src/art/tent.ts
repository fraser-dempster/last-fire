import type { Land } from './land';
import { TENT } from './layout';
import { BARK, CANVAS } from './palette';

const HIGH = 27;
/** Half its width at the ground. */
const HALF = 12;
const POLES = 5;

/** Whether the tent stands in front of this spot on the ground. */
export const isTent = (x: number, y: number) =>
  y <= TENT.y && Math.abs(x - TENT.x) <= Math.round((HALF * (y - TENT.y + HIGH)) / HIGH);

/** Two flat sides of canvas around a dark doorway, and the tips of its poles. */
export function paintTent(land: Land) {
  land.foot = TENT.y;
  const top = TENT.y - HIGH;
  for (let down = 0; down <= HIGH; down++) {
    const half = Math.round((HALF * down) / HIGH);
    const door = down < 8 ? -1 : Math.round((down - 8) * 0.36);
    for (let x = -half; x <= half; x++) {
      const out = Math.abs(x);
      if (out <= door) land.set(TENT.x + x, top + down, BARK, 0);
      // The hem of the door catches the light, and so does the edge nearest the fire.
      else if (out === door + 1 || x === -half) land.set(TENT.x + x, top + down, CANVAS, 4);
      else land.set(TENT.x + x, top + down, CANVAS, x > 0 ? 1 : 3);
    }
  }
  for (let up = 1; up <= POLES; up++)
    for (const side of [-1, 1])
      land.set(TENT.x + side * Math.round(up / 2), top - up, BARK, side < 0 ? 3 : 2);
  land.foot = null;
}
