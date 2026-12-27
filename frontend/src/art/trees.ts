import { ell, hsh, rect, sprite, stamp, type Sprite, type Surface } from './draw';
import { OL, T, TRK, type TimeOfDay } from './palette';

// chunky outlined fir: scalloped tiers, light on the side facing the fire
export const TC: Record<string, Sprite> = {};
function fir(tm: TimeOfDay, w: number, tiers: number, flip: number) {
  const id = tm + w + tiers + flip;
  if (TC[id]) return TC[id];
  const p = T[tm],
    s = sprite(),
    k = TRK[tm],
    top = -tiers * 11 - 6;
  rect(s, -3, -7, 7, 8, k[0]);
  rect(s, flip ? 1 : -3, -7, 3, 8, k[1]);
  for (let t = tiers - 1; t >= 0; t--) {
    const y0 = top + t * 11,
      hw = w * (0.42 + (0.58 * (t + 1)) / tiers),
      h = 17;
    for (let j = 0; j < h; j++) {
      const u = j / (h - 1),
        ww = 1 + hw * Math.pow(u, 0.8);
      for (let x = -Math.round(ww); x <= Math.round(ww); x++) {
        if (j > h - 4) {
          const sc = ((x % 7) + 7) % 7,
            cutd = [3, 1, 0, 0, 0, 1, 3][sc];
          if (j > h - 1 - cutd) continue;
        }
        const f = (flip ? -x : x) / ww;
        let c = p.tree[1];
        if (j > h - 6 && hsh(x + t * 9, j) > 0.25) c = p.tree[0];
        else if (f > 0.15 && u < 0.75 && (x + j * 2) % 5 < 3) c = p.tree[2];
        else if (f < -0.55) c = p.tree[0];
        if (t < tiers - 1 || j > 2) s.set(x, y0 + j, c);
        else s.set(x, y0 + j, p.tree[2]);
      }
    }
  }
  return (TC[id] = s);
}
export function bush(d: Surface, tm: TimeOfDay, cx: number, cy: number, sz: number, berry: number) {
  const p = T[tm],
    s = sprite();
  [
    [-sz * 0.7, 1, sz * 0.6],
    [sz * 0.7, 1, sz * 0.6],
    [0, -1, sz * 0.8],
  ].forEach((q) => ell(s, q[0], q[1], q[2], q[2] * 0.75, p.tree[1]));
  [
    [-sz * 0.5, -1, sz * 0.32],
    [sz * 0.2, -sz * 0.35, sz * 0.4],
  ].forEach((q) => ell(s, q[0], q[1], q[2], q[2] * 0.55, p.tree[2]));
  for (let i = 0; i < 7; i++) {
    const x = Math.round((hsh(i, cx) - 0.5) * sz * 2),
      y = Math.round((hsh(i, cy) - 0.4) * sz * 0.8);
    if (s.has(x, y)) {
      s.set(x, y, berry && i % 2 ? '#e2555f' : p.tree[0]);
      if (berry && i % 2) s.set(x + 1, y, '#e2555f');
    }
  }
  stamp(d, s, cx, cy, OL[tm]);
}
/** Where each fir stands, its half width, its tiers, and whether it's mirrored. */
export const TREES: [x: number, y: number, w: number, tiers: number, flip: number][] = [
  [27, 101, 15, 4, 0],
  [166, 100, 15, 4, 1],
  [4, 116, 20, 6, 0],
  [190, 118, 20, 6, 1],
  [171, 124, 17, 4, 1],
  [2, 150, 17, 4, 0],
];
export const BUSHES: [x: number, y: number, size: number, berries: number][] = [
  [77, 104, 7, 1],
  [184, 142, 9, 0],
  [12, 164, 9, 1],
];
/** Anything standing lower than this is in front of the tent. */
const FRONT = 130;
export function drawTrees(d: Surface, tm: TimeOfDay, t: number, front: boolean) {
  const sw = (k: number) => (Math.sin(t * 0.8 + k) > 0.86 ? 1 : 0);
  TREES.forEach(([x, y, w, tiers, flip], i) => {
    if (y > FRONT === front) stamp(d, fir(tm, w, tiers, flip), x + sw(i), y, OL[tm]);
  });
  for (const [x, y, size, berries] of BUSHES)
    if (y > FRONT === front) bush(d, tm, x, y, size, berries);
}
