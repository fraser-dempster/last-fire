import { bay, ell, hsh, rect, vn, type Surface } from './draw';
import { FX, FY } from './layout';
import { logRot } from './logs';

// Fire size `s` goes from 0 (out) to 1 (roaring). `t` is time in seconds.
// warm light in 4 dithered rings: returns 0 (dark) to 4 (brightest)
export const lightAt = (x: number, y: number, R: number) => {
  const q = Math.hypot(x - FX, (y - FY - 2) * 1.35) / R;
  let v = (1 - q) * 4.4;
  if (v <= 0) return 0;
  const b = Math.floor(v);
  return Math.min(4, b + (v - b > bay(x, y) ? 1 : 0));
};
export const STONE = ['#b3b0b8', '#87869a', '#5a5870'];
export function stones(d: Surface, front: boolean) {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2,
      x = FX + Math.cos(a) * 19,
      y = FY + 4 + Math.sin(a) * 6.5;
    if (Math.sin(a) > -0.15 !== front) continue;
    ell(d, x, y, 3.2, 2.2, STONE[1]);
    rect(d, Math.round(x) - 2, Math.round(y) - 2, 4, 1, STONE[0]);
    rect(d, Math.round(x) - 2, Math.round(y) + 2, 5, 1, STONE[2]);
  }
}
export function fireLogs(d: Surface, n: number) {
  const c = ['#6e4530', '#432820', '#86583c', '#d9a873'];
  logRot(d, FX - 5, FY + 4, 19, 5, 0.22, c);
  logRot(d, FX + 5, FY + 4, 19, 5, Math.PI - 0.22, c);
  if (n > 0.35) logRot(d, FX, FY + 1, 17, 5, 0, c);
  if (n > 0.65) {
    logRot(d, FX - 4, FY - 2, 14, 4, -0.8, c);
    logRot(d, FX + 4, FY - 2, 14, 4, Math.PI + 0.8, c);
  }
  for (let i = 0; i < 9; i++)
    d.set(FX - 8 + i * 2, FY + 5 - (i % 3), i % 2 ? '#ff7a2e' : '#e2402f');
}
export const FC = ['#c9302c', '#ee5a24', '#fb8b24', '#fdc23e', '#fff0b0'];
export function drawFire(d: Surface, s: number, t: number) {
  if (s <= 0.02) return;
  const Hh = 10 + s * 36,
    Wd = 5 + s * 11;
  for (let i = 0; i < Hh * 1.15; i++)
    for (let x = -Wd * 1.5; x <= Wd * 1.5; x++) {
      const h = i / Hh,
        xx = x + Math.sin(i * 0.13 - t * 5) * h * 4 * s;
      const w = Wd * (h < 0.18 ? 0.75 + h * 1.4 : Math.pow(Math.max(0, 1.12 - h), 0.8) * 1.08);
      const e = 1 - Math.abs(xx) / Math.max(0.1, w);
      const n = vn(xx * 0.2 + 9, i * 0.13 + t * 7.5),
        m = vn(xx * 0.42, i * 0.24 + t * 11);
      let v = e * 0.95 + (n - 0.5) * (0.5 + h * 0.9) + (m - 0.5) * 0.35 - h * 0.42;
      if (v < 0.06) continue;
      const k = v > 0.8 ? 4 : v > 0.58 ? 3 : v > 0.36 ? 2 : v > 0.18 ? 1 : 0;
      d.set(FX + Math.round(x), FY + 3 - i, FC[k]);
    }
}
export function flameTongue(d: Surface, s: number, t: number) {
  for (let i = 0; i < 4; i++) {
    const ph = (t * 1.3 + i * 0.27) % 1;
    if (ph > 0.6) continue;
    const x = FX + Math.round((hsh(i, Math.floor(t * 1.3 + i * 0.27)) - 0.5) * 16 * s),
      y = FY - Math.round((10 + s * 34) * (0.85 + ph * 0.35));
    if (s > 0.15) {
      rect(d, x, y, 2, 3, FC[1]);
      d.set(x, y - 1, FC[0]);
    }
  }
}
