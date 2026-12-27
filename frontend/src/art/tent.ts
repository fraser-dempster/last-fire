import { rect, sprite, stamp, type Surface } from './draw';
import { T, type TimeOfDay } from './palette';

export function drawTent(d: Surface, tm: TimeOfDay) {
  const s = sprite(),
    n = T[tm].night,
    A = n === 1 ? ['#a8553f', '#803a38', '#c97a4e'] : ['#e0713f', '#b04f35', '#f39a55'],
    H0 = 26;
  for (let j = 0; j < H0; j++) {
    const hw = 2 + j * 0.72;
    for (let x = -Math.round(hw); x <= Math.round(hw) + 10; x++) {
      const back = x > hw;
      if (back && x > hw + Math.min(10, j * 0.6)) continue;
      let c = back ? A[1] : A[0];
      if (!back && (x + 60) % 8 < 2) c = A[2];
      const dw = (j - 8) * 0.42;
      if (!back && j > 8 && Math.abs(x) <= dw)
        c = Math.abs(x) > dw - 1.2 ? '#f3dcb0' : n ? '#2a1a2c' : '#4a2c30';
      s.set(x, j - H0, c);
    }
  }
  stamp(d, s, 40, 121, '#3b1d1a');
  rect(d, 39, 92, 2, 4, '#7a4a30');
}
