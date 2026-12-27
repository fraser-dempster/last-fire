/** Anything you can put a coloured pixel on. */
export interface Surface {
  set(x: number, y: number, color: string): void;
}
/** A small picture you build once, then stamp onto a surface with an outline. */
export interface Sprite extends Surface {
  M: Map<string, string>;
  has(x: number, y: number): boolean;
}

export const BAY = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
export const bay = (x: number, y: number) => (BAY[y & 3][x & 3] + 0.5) / 16;
export const hsh = (x: number, y: number) => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export const vn = (x: number, y: number) => {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b,
    s = u * u * (3 - 2 * u),
    q = v * v * (3 - 2 * v);
  const l = (p: number, r: number, t: number) => p + (r - p) * t;
  return l(l(hsh(a, b), hsh(a + 1, b), s), l(hsh(a, b + 1), hsh(a + 1, b + 1), s), q);
};
export const disc = (d: Surface, cx: number, cy: number, r: number, c: string) => {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) d.set(cx + x, cy + y, c);
};
export const ell = (d: Surface, cx: number, cy: number, rx: number, ry: number, c: string) => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      if (((x - cx) / (rx + 0.2)) ** 2 + ((y - cy) / (ry + 0.2)) ** 2 <= 1) d.set(x, y, c);
};
export const rect = (d: Surface, x: number, y: number, w: number, h: number, c: string) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d.set(x + i, y + j, c);
};
export const sprite = (): Sprite => {
  const M = new Map<string, string>();
  return {
    M,
    set(x, y, c) {
      M.set(Math.round(x) + ',' + Math.round(y), c);
    },
    has(x, y) {
      return M.has(x + ',' + y);
    },
  };
};
/** Finding a sprite's outline is slow, so sprites that get stamped again keep theirs. */
const stamped = new WeakMap<Sprite, [x: number, y: number, color: string][]>();
export const stamp = (d: Surface, s: Sprite, ox: number, oy: number, ol?: string) => {
  let dots = stamped.get(s);
  if (!dots) {
    dots = [];
    const P = [...s.M].map(
      ([k, c]) => [...k.split(',').map(Number), c] as [number, number, string],
    );
    if (ol)
      for (const [x, y] of P)
        for (const [i, j] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (!s.has(x + i, y + j)) dots.push([x + i, y + j, ol]);
    dots.push(...P);
    stamped.set(s, dots);
  }
  for (const [x, y, c] of dots) d.set(ox + x, oy + y, c);
};
