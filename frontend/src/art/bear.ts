import { ell, rect, sprite, type Surface } from './draw';
import { BX, BY } from './layout';
import { DK, T, type TimeOfDay } from './palette';

export interface BearState {
  /** breathing in */ br?: boolean;
  /** looking up at a falling log */ look?: boolean;
  /** ear twitch */ ear?: boolean;
  asleep?: boolean;
  /** arms in the air */ cheer?: boolean;
  /** without the marshmallow */ empty?: boolean;
  /** scarf flutter */ fl?: number;
  /** fire size, for the warm edge light */ fire?: number;
  /** how toasted the marshmallow is, 0 to 2 */ toast?: number;
}

export function bear(tm: TimeOfDay, s: BearState) {
  const n = T[tm].night,
    d = sprite();
  const f =
    n === 1
      ? ['#8a5134', '#653725', '#a86a40', '#d9a873']
      : n
        ? ['#9c5c36', '#744128', '#ba7843', '#e6b57c']
        : ['#ad6a3a', '#824a2b', '#c98849', '#efc78d'];
  const b = s.br ? 1 : 0,
    z = s.asleep,
    hx = z ? 2 : s.look ? 0 : 1,
    hy = z ? 6 : -b - (s.look ? 1 : 0);
  ell(d, 27, 35, 4.6, 2.6, f[1]);
  d.set(30, 34, f[3]);
  d.set(31, 35, f[3]); // far foot
  ell(d, 16, 27 - b * 0.5, 10.5, 9.5 + b * 0.5, f[0]);
  for (let y = 18; y < 36; y++)
    for (let x = 4; x < 11; x++) if (d.has(x, y) && x < 8 + Math.sin(y * 0.5)) d.set(x, y, f[1]);
  ell(d, 20, 25 - b, 4.5, 5, f[2]);
  ell(d, 18, 27 - b, 5, 5, f[0]);
  ell(d, 14, 33, 8, 4.4, f[0]);
  [
    [8, 30],
    [9, 29],
    [11, 28],
    [13, 28],
    [15, 28],
  ].forEach((q) => d.set(q[0], q[1], f[1]));
  ell(d, 20, 35, 4.4, 2, f[1]);
  ell(d, 10, 31, 4, 3.4, f[1]);
  rect(d, 9, 28, 3, 5, f[3]);
  rect(d, 8, 29, 5, 3, f[3]);
  d.set(9, 29, '#fff0d0');
  const E = (x: number, y: number, rr: number, c: string) => {
    ell(d, x + hx, y + hy, rr, rr, f[0]);
    ell(d, x + hx + 0.6, y + hy + 0.7, rr - 1.8, rr - 1.8, c);
  };
  E(25, 4.6, 3, f[1]);
  ell(d, 18 + hx, 12 + hy, 10, 8.6, f[0]);
  for (let y = 4; y < 22; y++)
    for (let x = 7; x < 13; x++)
      if (d.has(x + hx, y + hy) && x < 10.5 + Math.sin(y * 0.6) * 0.8) d.set(x + hx, y + hy, f[1]);
  ell(d, 21 + hx, 8 + hy, 5, 3, f[2]);
  E(12 + (s.ear ? -1 : 0), 5 + (s.ear ? 1 : 0), 3.5, f[1]);
  ell(d, 28 + hx, 12.5 + hy, 2.6, 2.4, f[3]);
  rect(d, 29 + hx, 10 + hy, 2, 2, DK);
  d.set(29 + hx, 14 + hy, DK); // muzzle
  if (z) {
    rect(d, 24 + hx, 10 + hy, 3, 1, DK);
  } else if (s.cheer) {
    // Eyes squeezed shut with joy
    d.set(24 + hx, 10 + hy, DK);
    rect(d, 25 + hx, 9 + hy, 2, 1, DK);
    d.set(27 + hx, 10 + hy, DK);
  } else {
    rect(d, 25 + hx, 8 + hy, 2, 3, DK);
    d.set(26 + hx, 8 + hy, '#ffffff');
  }
  rect(d, 24 + hx, 13 + hy, 2, 1, '#e9857c');
  [
    [14, 15],
    [18, 13],
    [16, 9],
    [20, 17],
  ].forEach((q) => {
    d.set(q[0] + hx, q[1] + hy, f[1]);
    d.set(q[0] + 1 + hx, q[1] + 1 + hy, f[1]);
  });
  const R = n === 1 ? ['#cf3f45', '#93283a', '#ec6a5c'] : ['#df4640', '#a82f38', '#f47f66'];
  if (z) {
    const B = ['#4f78c4', '#38579a', '#f0ead2'];
    for (let y = 22; y < 38; y++) {
      const w = Math.min(15, 9 + (y - 22) * 0.8);
      for (let x = -w; x <= w; x++) {
        const q = (y + (Math.abs(x) >> 2)) % 6;
        d.set(17 + x, y - (b && y < 28 ? 1 : 0), q === 0 ? B[2] : q === 3 ? B[1] : B[0]);
      }
    }
  } else {
    for (let x = 8; x <= 27; x++) {
      const y = 19 - b + Math.round((1 - ((x - 17.5) / 9.5) ** 2) * 1.6);
      rect(d, x, y, 1, 3, R[0]);
      d.set(x, y, R[2]);
      if (x < 12 || x % 5 === 0) d.set(x, y + 2, R[1]);
    }
    const fl = s.fl || 0;
    for (let i = 0; i < 9; i++) {
      const o = Math.round(Math.sin(i * 0.4 + fl) * i * 0.12);
      rect(d, 15 + o, 22 - b + i, 4, 1, i === 6 ? '#f6dfae' : R[0]);
      d.set(15 + o, 22 - b + i, R[1]);
    }
    if (s.cheer) {
      for (const [x, lean] of [
        [6, -1],
        [27, 1],
      ]) {
        for (let i = 0; i < 9; i++) ell(d, x + lean * i * 0.5, 24 - i * 1.6, 2.4, 2.2, f[0]);
        ell(d, x + lean * 4.5, 9, 2.6, 2.4, f[2]);
      }
    } else {
      ell(d, 24.5, 26 - b, 4.6, 2.8, f[0]);
      rect(d, 22, 28 - b, 6, 1, f[1]);
      ell(d, 28.5, 25 - b, 2, 2, f[2]);
    }
  }
  // warm edge on the side facing the fire
  const g = s.fire == null ? 1 : s.fire,
    rim = n ? '#ffbe6a' : '#e9ad68',
    pts = [...d.M.keys()].map((k) => k.split(',').map(Number)),
    RM: [number, number][] = [];
  if (g > 0.12)
    pts.forEach(([x, y]) => {
      if (y > 33 || x < 12) return;
      const c = d.M.get(x + ',' + y);
      if (c === DK) return;
      if ((!d.has(x + 1, y) || (!d.has(x, y - 1) && x > 14)) && (n || (x + y) % 2)) RM.push([x, y]);
    });
  RM.forEach((q) => d.set(q[0], q[1], rim));
  const O: [number, number][] = [];
  pts.forEach(([x, y]) =>
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].forEach((q) => {
      if (!d.has(x + q[0], y + q[1])) O.push([x + q[0], y + q[1]]);
    }),
  );
  O.forEach((q) => d.set(q[0], q[1], DK));
  if (!z && !s.cheer && !s.empty) {
    for (let i = 0; i < 13; i++)
      d.set(30 + i, 24 - b - Math.round(i * 0.62), i % 4 === 3 ? '#6b4128' : '#9a663c');
    const m = ['#fff8ea', '#f8dfae', '#e0a45f'][s.toast || 0],
      q = ['#e6cfae', '#d9ab70', '#a5683a'][s.toast || 0];
    rect(d, 42, 13 - b, 5, 5, m);
    rect(d, 42, 17 - b, 5, 1, q);
    rect(d, 46, 13 - b, 1, 5, q);
    [
      [42, 12],
      [43, 12],
      [44, 12],
      [45, 12],
      [46, 12],
      [42, 18],
      [43, 18],
      [44, 18],
      [45, 18],
      [46, 18],
      [47, 13],
      [47, 14],
      [47, 15],
      [47, 16],
      [47, 17],
    ].forEach((o) => d.set(o[0], o[1] - b, DK));
  }
  return d.M;
}
/** Moves the bear from its seat. It shrinks towards its feet as it gets further away. */
export interface BearMove {
  dx: number;
  dy: number;
  scale?: number;
  flip?: boolean;
}
const MIDDLE = 17;
const FEET = 37;
export function drawBear(
  d: Surface,
  tm: TimeOfDay,
  s: BearState,
  { dx, dy, scale = 1, flip }: BearMove = { dx: 0, dy: 0 },
) {
  bear(tm, s).forEach((c, k) => {
    const [x, y] = k.split(',').map(Number);
    const side = Math.round((x - MIDDLE) * scale) * (flip ? -1 : 1);
    d.set(BX + MIDDLE + dx + side, BY + FEET + dy + Math.round((y - FEET) * scale), c);
  });
}

/** Add a pose here and it shows up on the art preview page. */
export const BEAR_POSES = {
  Watching: {},
  'Looking up': { look: true },
  Asleep: { asleep: true },
  Cheering: { cheer: true },
  Running: { empty: true },
} satisfies Record<string, BearState>;
