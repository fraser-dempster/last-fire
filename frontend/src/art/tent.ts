import { ramp, type Layer } from './draw';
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

/** Half the width of the doorway this far down from the top. */
const doorAt = (down: number) => (down < 8 ? -1 : Math.round((down - 8) * 0.36));

/** Two flat sides of canvas around a dark doorway, and the tips of its poles. */
export function paintTent(land: Land) {
  land.foot = TENT.y;
  const top = TENT.y - HIGH;
  for (let down = 0; down <= HIGH; down++) {
    const half = Math.round((HALF * down) / HIGH);
    const door = doorAt(down);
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

const LAMP = ramp('#6e3420', '#b8602c', '#e8923f', '#ffc76b');
/** Which of those it is this far down from the top of the tent, and this far in from the flap. */
function lampAt(down: number, inside: number) {
  if (down < 11) return 0;
  if (down < 14 || (inside < 1 && down < 21)) return 1;
  return down < 18 || inside < 1 || (inside < 2 && down < 23) ? 2 : 3;
}
/** He lights a lamp in there. It shows in the doorway and just outside it, and the canvas stays
 * dark. `age` counts from the first spark. */
export function drawLamp(d: Layer, age: number) {
  if (age < 0) return;
  const k = age < 0.08 ? 0.5 : age < 0.16 ? 0.15 : 1;
  for (let down = 0; down <= HIGH; down++) {
    const door = doorAt(down);
    for (let x = -door; x <= door; x++)
      d.blend(TENT.x + x, TENT.y - HIGH + down, LAMP[lampAt(down, door - Math.abs(x))], k);
  }
  for (let y = 1; y < 6; y++)
    for (let x = -6 - y; x <= 6 + y; x++)
      d.blend(TENT.x + x, TENT.y + y, LAMP[1], (y < 3 ? 0.34 : 0.16) * k);
}
