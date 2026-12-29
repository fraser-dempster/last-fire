import { clamp, hex, mix256, type Layer } from './draw';

/** How many flat steps the edges get darker in. Dots mix each step into the next. */
const STEPS = 7;
const EDGE = hex('#050712');
const DOTS = [0.2, 0.7, 0.95, 0.45];
/** Distances are kept as whole numbers, this many to the edge of the screen. */
const UNIT = 128;

let far = new Uint8Array();
let builtFor = '';
/** How far each pixel is from the fire, measured so every edge of the screen is equally far. */
function getFar({ w, h, ox, oy }: Layer) {
  const key = [w, h, ox, oy].join(' ');
  if (key === builtFor) return far;
  builtFor = key;
  far = new Uint8Array(w * h);
  // On a short screen the top and bottom would crowd the camp, so there they start further out.
  const up = Math.max(oy, 100);
  const down = Math.max(90, Math.min(h - oy, 130));
  for (let y = 0; y < h; y++) {
    const along = (y - oy) / (y < oy ? up : down);
    for (let x = 0; x < w; x++) {
      const across = (x - ox) / Math.max(70, x < ox ? ox : w - ox);
      let away = Math.sqrt(across * across + along * along) * UNIT;
      // Math.hypot is slow, so it only settles which side of a whole number the closest calls fall.
      if (Math.abs(away - Math.round(away)) < 1e-9) away = Math.hypot(across, along) * UNIT;
      far[y * w + x] = Math.min(255, away);
    }
  }
  return far;
}

/** Darkens the picture towards its edges. The smaller the `fire`, the further in the dark comes. */
export function drawVignette(d: Layer, { fire, dawn }: { fire: number; dawn: number }) {
  const { data, w, h } = d;
  const far = getFar(d);
  const clear = 0.12 + 0.38 * clamp(fire);
  const darkest = (0.96 - 0.1 * clamp(fire)) * (1 - 0.75 * dawn);
  // How much dark each distance gets, once for each kind of dot instead of once for each pixel.
  // Out of 256.
  const dark = new Uint16Array(DOTS.length * 256);
  for (let i = 0; i < dark.length; i++) {
    const near = clamp(((i & 255) / UNIT - clear) / 0.62);
    dark[i] = Math.round((Math.floor(near * STEPS + DOTS[i >> 8]) / STEPS) * darkest * 256);
  }
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      const k = dark[(y & 1) * 512 + (x & 1) * 256 + far[i]];
      if (k) data[i] = mix256(data[i], EDGE, k);
    }
}
