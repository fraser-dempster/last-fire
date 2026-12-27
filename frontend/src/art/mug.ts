import { ell, rect, sprite, stamp, type Surface } from './draw';
import { DK } from './palette';

export function drawMug(d: Surface, t: number) {
  const x = 34,
    y = 176,
    s = sprite();
  ell(s, 4, 8, 9, 4, '#b87a48');
  ell(s, 4, 6, 9, 4, '#e8b878');
  ell(s, 4, 6, 6, 2.5, '#cf9a5c');
  ell(s, 4, 6, 3, 1.2, '#e8b878');
  rect(s, -5, 8, 18, 5, '#7d4a2c');
  rect(s, -5, 8, 4, 5, '#5f3622');
  stamp(d, s, x, y, DK);
  const m = sprite();
  rect(m, 0, 0, 6, 6, '#3fa3a0');
  rect(m, 0, 0, 6, 1, '#f2f7ec');
  rect(m, 4, 1, 2, 5, '#2b7d82');
  rect(m, 6, 1, 2, 1, '#3fa3a0');
  rect(m, 7, 2, 1, 2, '#3fa3a0');
  rect(m, 6, 4, 2, 1, '#3fa3a0');
  stamp(d, m, x + 1, y, DK);
  for (let i = 0; i < 7; i++)
    if ((i + Math.floor(t * 4)) % 4)
      d.set(x + 4 + Math.round(Math.sin(i * 0.8 + t * 2) * 1.2), y - 3 - i, '#f4f1ea');
}
