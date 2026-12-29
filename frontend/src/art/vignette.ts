import { clamp, hex, mix256, type Layer } from './draw';

/** How many flat steps the edges get darker in. Dots mix each step into the next. */
const STEPS = 7;
const EDGE = hex('#050712');
const DOTS = [0.4, 0.55, 0.65, 0.48];
/** Distances are kept squared, this many steps to the edge of the screen, so nothing needs a root. */
const UNIT = 1024;
const MOST = UNIT * 4;

/** Darkens the picture towards its edges. The smaller the `fire`, the further in the dark comes. */
export function drawVignette(d: Layer, { fire, dawn }: { fire: number; dawn: number }) {
  const { data, w, h, ox, oy } = d;
  const clear = 0.16 + 0.4 * clamp(fire);
  const darkest = (0.96 - 0.1 * clamp(fire)) * (1 - 0.75 * dawn);
  // How much dark each distance gets, out of 256, once for each kind of dot.
  const dark = DOTS.map((dot) => {
    const row = new Uint16Array(MOST + 1);
    for (let i = 0; i <= MOST; i++)
      row[i] = Math.round(
        (Math.floor(clamp((Math.sqrt(i / UNIT) - clear) / 0.62) * STEPS + dot) / STEPS) *
          darkest *
          256,
      );
    return row;
  });
  // On a short screen the top and bottom would crowd the camp, so there they start further out.
  const up = Math.max(oy, 100);
  const down = Math.max(90, Math.min(h - oy, 130));
  const across = new Float64Array(w);
  for (let x = 0; x < w; x++)
    across[x] = ((x - ox) / Math.max(70, x < ox ? ox : w - ox)) ** 2 * UNIT;
  for (let y = 0, i = 0; y < h; y++) {
    const along = ((y - oy) / (y < oy ? up : down)) ** 2 * UNIT;
    const even = dark[(y & 1) * 2];
    const odd = dark[(y & 1) * 2 + 1];
    for (let x = 0; x < w; x++, i++) {
      const far = across[x] + along;
      const k = (x & 1 ? odd : even)[far < MOST ? far | 0 : MOST];
      if (k) data[i] = mix256(data[i], EDGE, k);
    }
  }
}
