import { hsh, vn, type Surface } from './draw';
import { ridgeC } from './hills';
import { FX, FY, H, HZ, W } from './layout';
import { T, type TimeOfDay } from './palette';

export const dirtQ = (x: number, y: number) =>
  ((x - FX) / 50) ** 2 + ((y - FY - 8) / 25) ** 2 + vn(x * 0.16, y * 0.2) * 0.34;
export function drawGround(d: Surface, tm: TimeOfDay) {
  const p = T[tm];
  for (let x = 0; x < W; x++)
    for (let y = ridgeC(x) + 6; y < H; y++) {
      let c = p.g[0];
      const q = dirtQ(x, y);
      if (q < 1) {
        c = p.dirt[0];
        const k = hsh(x >> 1, y >> 1);
        if (k > 0.93) c = p.dirt[1];
        if (dirtQ(x, y - 2) >= 1) c = p.dirt[1];
      } else if (dirtQ(x, y - 1) < 1 || dirtQ(x - 1, y) < 1 || dirtQ(x + 1, y) < 1) c = p.g[1];
      else if (vn(x * 0.07 + 40, y * 0.1) > 0.6) c = p.g[1];
      d.set(x, y, c);
    }
  for (let i = 0; i < 230; i++) {
    const x = Math.floor(hsh(i, 21) * W),
      y = Math.floor(HZ + 24 + hsh(i, 22) * (H - HZ - 26));
    if (dirtQ(x, y) < 1.12) continue;
    const c = p.g[hsh(i, 23) > 0.4 ? 2 : 1];
    d.set(x, y, c);
    d.set(x - 1, y - 1, c);
    d.set(x + 1, y - 1, c);
    if (hsh(i, 24) > 0.5) {
      d.set(x - 1, y - 2, c);
      d.set(x + 2, y - 2, c);
    }
  }
  [
    [20, 150],
    [33, 186],
    [150, 192],
    [172, 160],
    [60, 196],
    [128, 184],
    [22, 170],
    [182, 184],
    [74, 104],
    [160, 132],
  ].forEach(([x, y], i) => {
    const c =
      i % 3 === 0
        ? ['#f7a8c4', '#ffe27a']
        : i % 3 === 1
          ? ['#fff3dc', '#f4b73f']
          : ['#9db4ff', '#fff3dc'];
    const n = p.night === 1;
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].forEach((q) =>
      d.set(x + q[0], y + q[1], n ? ['#a56f9a', '#b9b6c9', '#7282cf'][i % 3] : c[0]),
    );
    d.set(x, y, n ? '#d8c27a' : c[1]);
    d.set(x, y + 2, p.g[1]);
  });
}
