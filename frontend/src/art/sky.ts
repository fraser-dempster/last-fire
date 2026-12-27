import { bay, disc, hsh, rect, type Surface } from './draw';
import { HZ, W } from './layout';
import { T, type TimeOfDay } from './palette';

export const STARS = Array.from({ length: 75 }, (_, i) => ({
  x: Math.floor(hsh(i, 1) * W),
  y: Math.floor(hsh(i, 2) * HZ * 0.75),
  b: hsh(i, 4),
  p: hsh(i, 5) * 9,
}));
export function drawSky(d: Surface, tm: TimeOfDay) {
  const s = T[tm].sky;
  for (let y = 0; y < HZ + 8; y++)
    for (let x = 0; x < W; x++) {
      const v = Math.min(4.999, (y / HZ) * 5.4),
        b = Math.floor(v),
        f = Math.max(0, (v - b - 0.5) / 0.5);
      d.set(x, y, s[f > bay(x, y) ? b + 1 : b]);
    }
}
/** `low` is how many pixels the moon or sun has sunk towards the hills. */
export function drawLights(d: Surface, tm: TimeOfDay, t: number, low = 0) {
  if (tm === 'Night' || tm === 'Dusk')
    STARS.forEach((s, i) => {
      if (tm === 'Dusk' && (i % 3 || s.y > 22)) return;
      const tw = Math.sin(t * 1.7 + s.p);
      if (tw > -0.75) {
        d.set(s.x, s.y, s.b > 0.8 ? '#ffffff' : tw > 0.3 ? '#aebae4' : '#6d7bb0');
        if (s.b > 0.94 && tw > 0.4) {
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].forEach((q) => d.set(s.x + q[0], s.y + q[1], '#6d7bb0'));
        }
      }
    });
  if (tm === 'Night') {
    for (let y = -9; y <= 9; y++)
      for (let x = -9; x <= 9; x++)
        if (x * x + y * y <= 84 && (x + 5) ** 2 + (y + 2) ** 2 > 66)
          d.set(100 + x, 32 + low + y, (x - y) % 5 === 4 ? '#ded8b8' : '#f6f1d6');
  }
  if (tm === 'Midday') {
    disc(d, 100, 32, 9, '#fff6bf');
    disc(d, 100, 32, 6, '#fffbe0');
  }
  if (tm === 'Dawn') {
    disc(d, 98, 50 + low, 11, '#fee7b0');
    disc(d, 98, 50 + low, 8, '#fff4d2');
  }
  if (tm === 'Dusk') {
    disc(d, 98, 51, 12, '#ffc873');
    disc(d, 98, 51, 9, '#ffe09a');
  }
}
export function drawClouds(d: Surface, tm: TimeOfDay, t: number) {
  if (tm === 'Night') return;
  const c = {
    Dawn: ['#ffe2d2', '#f3c3c0'],
    Midday: ['#ffffff', '#d5e9f5'],
    Dusk: ['#e98a78', '#b9577a'],
  }[tm];
  [
    [10, 30, 30],
    [130, 38, 36],
    [75, 16, 22],
  ].forEach(([x, y, w], i) => {
    const o = (((x + t * (1 + i * 0.4)) % (W + 50)) - 25) | 0;
    rect(d, o, y, w, 3, c[0]);
    rect(d, o + 5, y - 2, (w * 0.5) | 0, 2, c[0]);
    rect(d, o + 9, y - 4, (w * 0.25) | 0, 2, c[0]);
    rect(d, o + 2, y + 3, w - 6, 1, c[1]);
  });
}
