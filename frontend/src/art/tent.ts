import { rect, sprite, stamp, type Sprite, type Surface } from './draw';
import { T, type TimeOfDay } from './palette';

/** Middle of the tent's base. */
export const TENT = { x: 41, y: 131 };

type Point = [x: number, y: number];
// Seen from the corner, with the door towards the fire. Measured from the middle of the base.
const BACK_TOP: Point = [-18, -38];
const BACK_FOOT: Point = [-27, -8];
const TOP: Point = [9, -43];
const LEFT_FOOT: Point = [-8, 3];
const RIGHT_FOOT: Point = [26, -1];
const between = (a: Point, b: Point, k: number): Point => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
];

const tents = new Map<TimeOfDay, Sprite>();
function tent(tm: TimeOfDay) {
  const made = tents.get(tm);
  if (made) return made;
  const s = sprite();
  const night = T[tm].night === 1;
  const [canvas, stripe, dark, darker, trim, inside, deep] = night
    ? ['#b8603f', '#d08a55', '#7a3a3c', '#5c2c36', '#e8c08a', '#3a2030', '#1d1120']
    : ['#e0713f', '#f39a55', '#b04f35', '#8c3d30', '#fbe3b0', '#5c3438', '#3a2028'];
  // The long side, turned away from the fire.
  for (let u = 0; u <= 1; u += 0.01)
    for (let v = 0; v <= 1; v += 0.01) {
      const [x, y] = between(
        between(TOP, BACK_TOP, u),
        between(LEFT_FOOT, BACK_FOOT, u),
        v + 0.05 * Math.sin(u * Math.PI) * (1 - v),
      );
      const color = v > 0.93 ? darker : (u * 5) % 1 < 0.28 ? canvas : v > 0.72 ? darker : dark;
      s.set(x, y, color);
    }
  // The front, with the door tied open.
  for (let v = 0; v <= 1; v += 0.008)
    for (let u = 0; u <= 1; u += 0.01) {
      const [x, y] = between(between(TOP, LEFT_FOOT, v), between(TOP, RIGHT_FOOT, v), u);
      const side = Math.abs(u - 0.5);
      const door = v < 0.3 ? 0 : 0.31 * Math.min(1, (v - 0.3) / 0.25);
      let color = side > 0.42 ? stripe : canvas;
      if (side < door) color = v > 0.9 ? inside : side > door - 0.06 ? inside : deep;
      else if (side < door + 0.07 && v > 0.3) color = trim;
      s.set(x, y, color);
    }
  // Poles crossing at the top.
  rect(s, TOP[0] - 2, TOP[1] - 4, 1, 5, '#8a5a3c');
  rect(s, TOP[0] + 1, TOP[1] - 4, 1, 5, '#8a5a3c');
  tents.set(tm, s);
  return s;
}

export function drawTent(d: Surface, tm: TimeOfDay, shake = 0) {
  // Ropes and pegs
  for (const [from, to] of [
    [BACK_TOP, [-34, -4]],
    [TOP, [34, 4]],
  ] as [Point, Point][]) {
    for (let k = 0; k <= 1; k += 0.02) {
      const [x, y] = between(from, to, k);
      d.set(TENT.x + x, TENT.y + y, '#8d7a68');
    }
    rect(d, TENT.x + to[0], TENT.y + to[1] - 1, 1, 3, '#5b3a28');
  }
  stamp(d, tent(tm), TENT.x + shake, TENT.y, '#3b1d1a');
}
