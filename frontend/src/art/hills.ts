import { hsh, vn, type Surface } from './draw';
import { H, HZ, W } from './layout';
import { T, type TimeOfDay } from './palette';

export const ridgeA = (x: number) =>
  Math.round(
    HZ - 13 - 7 * Math.sin(x * 0.035 + 1) - 4 * Math.sin(x * 0.083 + 2) - 2 * Math.sin(x * 0.19),
  );
export const ridgeB = (x: number) =>
  Math.round(HZ + 2 - 4 * Math.sin(x * 0.045 + 3.4) - 2 * Math.sin(x * 0.11 + 1));
export const tipB = (x: number) => {
  const k = Math.floor(x / 4),
    c = k * 4 + 2;
  return Math.max(0, Math.round(2 + hsh(k, 3) * 3 - Math.abs(x - c) * 1.6));
};
export const ridgeC = (x: number) =>
  Math.round(HZ + 13 - 3 * Math.sin(x * 0.05 + 5) - 2 * Math.sin(x * 0.13));
export const tipC = (x: number) => {
  const k = Math.floor(x / 7),
    c = k * 7 + 3;
  return Math.max(0, Math.round(5 + hsh(k, 9) * 6 - Math.abs(x - c) * 2));
};
export function drawHills(d: Surface, tm: TimeOfDay) {
  const p = T[tm];
  for (let x = 0; x < W; x++) {
    const a = ridgeA(x),
      b = ridgeB(x) - tipB(x),
      c = ridgeC(x) - tipC(x);
    for (let y = a; y < H; y++) {
      if (y >= c) break;
      let k = y >= b ? p.mid : y - a < 2 + vn(x * 0.3, 7) * 5 ? p.far2 : p.far;
      d.set(x, y, k);
    }
    for (let y = c; y < ridgeC(x) + 9; y++) d.set(x, y, p.near);
  }
}
