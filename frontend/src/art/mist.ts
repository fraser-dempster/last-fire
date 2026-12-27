// The banks of mist are adapted from Patch's pixelfx (weather/fog), MIT License, Copyright (c) 2026
// Patch, which follows Sprite Fusion's open-source fog
// (https://www.spritefusion.com/pixel-art-vfx/fog), MIT License, Copyright (c) 2026 Hugo Duprez.
import { hex, Layer, noise, ramp } from './draw';
import { Land } from './land';
import { paintTent } from './tent';

/** Hides whatever stands behind the tent. Painted only to know its shape. */
let tent: Land | null = null;
function hidden(x: number, y: number) {
  if (!tent) paintTent((tent = new Land(110, 90, 0, 80)));
  return x >= 0 && x < 110 && y >= -80 && y < 10 && !tent.isSky(x, y);
}

const TILE = 128;
/** Noise that repeats, so the mist can drift over it cheaply. */
let field: Float32Array | null = null;
function getField() {
  if (field) return field;
  field = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) {
      const k = x / TILE;
      const one = (from: number) =>
        noise((x + from) * 0.055, y * 0.17) * 0.7 + noise((x + from) * 0.15, y * 0.4 + 50) * 0.3;
      field[y * TILE + x] = one(0) * (1 - k) + one(-TILE) * k;
    }
  return field;
}
const MIST = ramp('#26345a', '#3a4d78', '#566d98');
const CREST = hex('#9db4d6');
/** From back to front. `base` is the ground it lies on, and `drift` how fast it rolls inwards. */
const BANKS = [
  { base: -36, high: 19, drift: 0.8, amount: 0.26 },
  { base: -2, high: 23, drift: 1.1, amount: 0.3 },
  { base: 44, high: 28, drift: 1.5, amount: 0.34 },
];

/** How long the ragged tip of a bank is. */
const TIP = 30;

/**
 * Low banks of mist that slide in from both sides as the fire dies. Each bank keeps its shape and
 * waits off the screen, so it moves in instead of growing or appearing.
 */
export function drawMist(
  d: Layer,
  { t, danger, width }: { t: number; danger: number; width: number },
) {
  const tile = getField();
  const long = Math.round(width * 0.5);
  const shown = Math.round(long * danger);
  const above = new Uint8Array(shown);
  BANKS.forEach(({ base, high, drift, amount }, n) => {
    for (const side of [-1, 1]) {
      above.fill(0);
      const slide = TILE * 1000 - Math.floor(t * drift) + n * 47 + (side + 1) * 30;
      // Where the top and bottom of the bank bulge, so they aren't flat.
      const bumps = Array.from(
        { length: shown },
        (_, edge) => noise((edge + long - shown + slide) * 0.13, n * 7 + side) * 0.5,
      );
      for (let y = base - high; y <= base + 7; y++) {
        const low = y < base ? (y - base + high) / high : 1 - (y - base) / 8;
        const row = ((y + n * 31 + 256) & (TILE - 1)) * TILE;
        for (let edge = 0; edge < shown; edge++) {
          // Where this is in the bank, from its thick end off the screen to its tip.
          const along = edge + long - shown;
          // Thins out to nothing at its tip, top and bottom, or a thick patch there would be cut off.
          const thin =
            Math.max(0, 1 - (long - along) / TIP) + Math.max(0, 1 - (low - bumps[edge]) * 3);
          const thick =
            low * 0.5 -
            thin +
            (1 - along / long) * 0.45 +
            0.1 +
            (tile[row + ((along + slide) & (TILE - 1))] - 0.5) * 1.3;
          const band = thick > 0.86 ? 3 : thick > 0.66 ? 2 : thick > 0.46 ? 1 : 0;
          const lit = band > 1 && above[edge] < band;
          above[edge] = band;
          const x = (side < 0 ? edge : width - 1 - edge) - d.ox;
          if (!band || (n === 0 && hidden(x, y))) continue;
          d.blend(x, y, lit ? CREST : MIST[band - 1], amount * (lit ? 1.3 : 0.6 + band * 0.25));
        }
      }
    }
  });
}
