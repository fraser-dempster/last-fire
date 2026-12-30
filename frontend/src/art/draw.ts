/** A color as the canvas stores it: alpha, blue, green, red. 0 is empty. */
export type Color = number;

export const hex = (text: string): Color => {
  const rgb = parseInt(text.slice(1), 16);
  return ((255 << 24) | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0;
};
/** Colors from dark to bright. */
export const ramp = (...colors: string[]) => colors.map(hex);

/** `k` is how much of `b` there is, out of 256. */
export function mix256(a: Color, b: Color, k: number): Color {
  const redBlue = (Math.imul(a & 0xff00ff, 256 - k) + Math.imul(b & 0xff00ff, k)) >>> 8;
  const green = (Math.imul(a & 0xff00, 256 - k) + Math.imul(b & 0xff00, k)) >>> 8;
  return (0xff000000 | (redBlue & 0xff00ff) | (green & 0xff00)) >>> 0;
}
export const mix = (a: Color, b: Color, amount: number) =>
  mix256(a, b, Math.round(clamp(amount) * 256));
export const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x));
/** The step of a ramp for 0 to 1. Pixel art picks a color, it doesn't fade between two. */
export const at = (colors: Color[], amount: number) =>
  colors[clamp(Math.floor(amount * colors.length), 0, colors.length - 1)];

/** A random number from 0 to 1 that's always the same for the same place. */
export const hash = (x: number, y = 0) => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export const smooth = (x: number) => x * x * (3 - 2 * x);
/** Smooth noise from 0 to 1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Add this before rounding down to a step, and two colors meet in a neat pattern of dots. */
export const dither = (x: number, y: number) =>
  (BAYER[(Math.round(y) & 3) * 4 + (Math.round(x) & 3)] + 0.5) / 16;
export const noise = (x: number, y = 0) => {
  const a = Math.floor(x);
  const b = Math.floor(y);
  const u = smooth(x - a);
  const top = hash(a, b) + (hash(a + 1, b) - hash(a, b)) * u;
  const low = hash(a, b + 1) + (hash(a + 1, b + 1) - hash(a, b + 1)) * u;
  return top + (low - top) * smooth(y - b);
};

/** A picture you can put pixels on. (ox, oy) is where its (0, 0) sits. */
export class Layer {
  readonly data: Uint32Array;
  readonly w: number;
  readonly h: number;
  ox: number;
  oy: number;
  constructor(w: number, h: number, ox = 0, oy = 0, data: Uint32Array = new Uint32Array(w * h)) {
    this.w = w;
    this.h = h;
    this.ox = ox;
    this.oy = oy;
    this.data = data;
  }
  private index(x: number, y: number) {
    x = Math.round(x + this.ox);
    y = Math.round(y + this.oy);
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? y * this.w + x : -1;
  }
  get(x: number, y: number): Color {
    const i = this.index(x, y);
    return i < 0 ? 0 : this.data[i];
  }
  set(x: number, y: number, color: Color) {
    const i = this.index(x, y);
    if (i >= 0) this.data[i] = color;
  }
  blend(x: number, y: number, color: Color, amount: number) {
    const i = this.index(x, y);
    if (i >= 0) this.data[i] = mix(this.data[i], color, amount);
  }
}

export function rect(d: Layer, x: number, y: number, w: number, h: number, color: Color) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d.set(x + i, y + j, color);
}
/** A flat ellipse. */
export function ell(d: Layer, cx: number, cy: number, rx: number, ry: number, color: Color) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      if (((x - cx) / (rx + 0.2)) ** 2 + ((y - cy) / (ry + 0.2)) ** 2 <= 1) d.set(x, y, color);
}
export function line(d: Layer, x0: number, y0: number, x1: number, y1: number, color: Color) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= steps; i++)
    d.set(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, color);
}
export interface Shading {
  colors: Color[];
  /** Where the light comes from. */
  light?: [x: number, y: number, z: number];
  /** How rough the surface is, 0 to 1. */
  fur?: number;
  /** Makes the whole part lighter or darker, -1 to 1. */
  lift?: number;
  /** Swaps the colors in places, for patterns. */
  pattern?(x: number, y: number): Color[] | undefined;
}
function shade(d: Layer, x: number, y: number, nx: number, ny: number, s: Shading) {
  const [lx, ly, lz] = s.light ?? [0.62, -0.45, 0.64];
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const rough = s.fur ? (noise(x * 0.55 + 40, y * 0.38 + 90) - 0.5) * s.fur : 0;
  const lit = 0.5 + 0.5 * (nx * lx + ny * ly + nz * lz) + rough + (s.lift ?? 0);
  d.set(x, y, at(s.pattern?.(x, y) ?? s.colors, (lit - 0.18) * 1.15));
}
/** A rounded shape, shaded in hard steps. */
export function ball(d: Layer, cx: number, cy: number, rx: number, ry: number, s: Shading) {
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++)
    for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1) shade(d, x, y, nx, ny, s);
    }
}
/** An arm, a leg or anything else that runs between two points. */
export function limb(
  d: Layer,
  [x0, y0, r0]: [x: number, y: number, r: number],
  [x1, y1, r1]: [x: number, y: number, r: number],
  s: Shading,
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const long = dx * dx + dy * dy || 1;
  const r = Math.max(r0, r1);
  for (let y = Math.floor(Math.min(y0, y1) - r); y <= Math.max(y0, y1) + r; y++)
    for (let x = Math.floor(Math.min(x0, x1) - r); x <= Math.max(x0, x1) + r; x++) {
      const along = clamp(((x - x0) * dx + (y - y0) * dy) / long);
      const wide = r0 + (r1 - r0) * along;
      const nx = (x - x0 - dx * along) / wide;
      const ny = (y - y0 - dy * along) / wide;
      if (nx * nx + ny * ny <= 1) shade(d, x, y, nx, ny, s);
    }
}

const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/** A one-pixel line around whatever has been drawn. */
export function outline(d: Layer, color: Color) {
  const drawn = d.data.slice();
  for (let y = 0; y < d.h; y++)
    for (let x = 0; x < d.w; x++) {
      if (drawn[y * d.w + x]) continue;
      for (const [i, j] of SIDES) {
        const px = x + i;
        const py = y + j;
        if (px < 0 || py < 0 || px >= d.w || py >= d.h || !drawn[py * d.w + px]) continue;
        d.data[y * d.w + x] = color;
        break;
      }
    }
}
/** Keeps pictures that are slow to draw. */
export function cached(draw: (key: string) => Layer) {
  const kept = new Map<string, Layer>();
  return (key: string) => {
    let layer = kept.get(key);
    if (!layer) kept.set(key, (layer = draw(key)));
    return layer;
  };
}
export interface StampOptions {
  flip?: boolean;
  scale?: number;
  /** Squashes it below 1 and stretches it above. It gets wider as it gets shorter. */
  tall?: number;
  /** Mixes the whole picture towards one color. */
  tint?: Color;
  amount?: number;
}
export function stamp(d: Layer, s: Layer, x: number, y: number, options: StampOptions = {}) {
  const { flip = false, scale = 1, tall = 1, tint = 0, amount = 0 } = options;
  const across = scale * (1 + (1 - tall) * 0.6);
  const down = scale * tall;
  x = Math.round(x);
  y = Math.round(y);
  const w = Math.round(s.w * across);
  const h = Math.round(s.h * down);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const color = s.data[Math.floor(j / down) * s.w + Math.floor(i / across)];
      if (!color) continue;
      const left = Math.round(i - s.ox * across);
      d.set(
        x + (flip ? -left : left),
        y + Math.round(j - s.oy * down),
        amount ? mix(color, tint, amount) : color,
      );
    }
}
