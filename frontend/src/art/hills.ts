import { hsh, rect, vn, type Surface } from './draw';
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
export const CAMPS = Array.from({ length: 20 }, (_, i) => {
  const x = Math.round(36 + i * 6.4);
  return { x, y: i % 2 ? ridgeB(x) + 2 : ridgeA(x) + 5 };
});
export const OUT = [7, 14, 2, 18, 10, 5, 12, 0, 16, 9, 3, 19, 6, 13, 1, 15, 8, 11, 17, 4];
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
export function drawCamps(d: Surface, tm: TimeOfDay, t: number, out: number) {
  CAMPS.forEach((c, i) => {
    const r = OUT.indexOf(i);
    if (r < out) {
      d.set(c.x - 1, c.y, '#2a2233');
      d.set(c.x, c.y, '#2a2233');
      d.set(c.x + 1, c.y, '#2a2233');
      const k = Math.floor(t * 3 + i) % 7;
      if (r === out - 1 || i % 3 === 0) {
        d.set(c.x + (k % 2), c.y - 2 - k, tm === 'Midday' ? '#e9eef2' : '#9aa0b8');
      }
      return;
    }
    const f = hsh(i, Math.floor(t * 7)) > 0.45;
    rect(d, c.x - 2, c.y + 1, 5, 1, '#7a2f2a');
    d.set(c.x - 2, c.y, '#c8452c');
    d.set(c.x + 2, c.y, '#c8452c');
    d.set(c.x - 1, c.y, '#ff8a2b');
    d.set(c.x, c.y, '#ffd257');
    d.set(c.x + 1, c.y, '#ff8a2b');
    d.set(c.x, c.y - 1, '#fff1b8');
    d.set(c.x - 1, c.y - 1, '#ff8a2b');
    d.set(c.x + 1, c.y - 1, '#ff8a2b');
    d.set(c.x, c.y - 2, '#ffb13d');
    d.set(c.x + (f ? -1 : 1), c.y - 2, '#ff6a2b');
    if (f) d.set(c.x, c.y - 3, '#ff6a2b');
  });
}
