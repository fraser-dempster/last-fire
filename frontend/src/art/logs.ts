import type { Rarity } from '../../../shared/api';
import { ell, hsh, rect, sprite, stamp, type Surface } from './draw';
import { DK } from './palette';

export function logRot(
  d: Surface,
  cx: number,
  cy: number,
  len: number,
  th: number,
  ang: number,
  c: string[],
) {
  const ca = Math.cos(ang),
    sa = Math.sin(ang),
    r = Math.ceil(len / 2 + 2);
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const u = x * ca + y * sa,
        v = -x * sa + y * ca;
      if (Math.abs(u) <= len / 2 && Math.abs(v) <= th / 2) {
        let k = c[0];
        if (u < -len / 2 + 2.2) k = Math.abs(v) < 0.8 ? c[1] : c[3];
        else if (v > th / 2 - 1.3) k = c[1];
        else if (v < -th / 2 + 1.1) k = c[2];
        else if (hsh(Math.round(u), Math.round(v) + 7) > 0.82) k = c[1];
        d.set(cx + x, cy + y, k);
      }
    }
}
export const LOGC: Record<Rarity, string[]> = {
  common: ['#8a5a3c', '#5e3a28', '#a9734c', '#f0d2a4'],
  uncommon: ['#c9622c', '#8f3f1c', '#ea8745', '#ffe0b0'],
  rare: ['#eab02e', '#b07a14', '#ffe07a', '#fff6d0'],
  epic: ['#9a5bd0', '#643490', '#c08cf0', '#f0dcff'],
  legendary: ['#35b7d8', '#1b7296', '#8cecff', '#efffff'],
};
export function drawPile(d: Surface) {
  [
    [150, 176],
    [160, 176],
    [155, 170],
  ].forEach((q) => {
    const s = sprite();
    rect(s, 0, -3, 12, 7, '#8d5632');
    rect(s, 0, 2, 12, 2, '#6a3d26');
    rect(s, 3, -2, 7, 1, '#ab7043');
    ell(s, 0, 0, 3.4, 3.4, '#f0c88a');
    ell(s, 0, 0, 1.6, 1.6, '#c98f55');
    stamp(d, s, q[0], q[1], DK);
  });
}
