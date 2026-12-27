import { ell, hsh, rect, type Surface } from './draw';
import { TENT } from './tent';

/** Where something is watching from, how big it is (1 to 3), and how dark it gets before it shows. */
const WATCHERS: [x: number, y: number, size: number, from: number][] = [
  [58, 82, 1, 0.05],
  [148, 86, 2, 0.15],
  [24, 88, 2, 0.25],
  [94, 80, 1, 0.3],
  [182, 98, 3, 0.4],
  [124, 82, 1, 0.45],
  [8, 112, 2, 0.5],
  [70, 88, 2, 0.6],
  [168, 116, 2, 0.65],
  [36, 76, 1, 0.7],
  [138, 92, 3, 0.75],
  [188, 128, 2, 0.8],
  [106, 86, 2, 0.85],
  [12, 138, 3, 0.9],
];
/** Where they gather once the bear is hiding. */
const AROUND_TENT: [dx: number, dy: number][] = [
  [-32, 12],
  [-16, 18],
  [2, 21],
  [21, 17],
  [38, 9],
  [46, -6],
  [38, -21],
];
/** The left eye at each size. The right one is its mirror image. */
const EYE = [['YY'], ['Y..', 'YYY', '.Y.'], ['Y....', 'YYKY.', 'YYKYY', '.YKY.']];

/** One pair of cat's eyes, and the shape they belong to. `open` goes from 0 (shut) to 1. */
export function eyes(d: Surface, x: number, y: number, size: number, open: number) {
  const rows = EYE[size - 1];
  const width = rows[0].length;
  // Only just darker than the dark
  if (size > 1) {
    ell(d, x, y + 2, width + 3, width + 1, '#070a16');
    rect(d, x - width - 1, y - width - 1, 2, 4, '#070a16');
    rect(d, x + width, y - width - 1, 2, 4, '#070a16');
  }
  if (open <= 0) return;
  for (const right of [false, true])
    rows.forEach((row, j) => {
      if (Math.abs(j - rows.length / 2) > (open * (rows.length + 1)) / 2) return;
      for (let i = 0; i < width; i++) {
        const at = right ? x + 1 + width - i : x - width + i;
        if (row[i] !== '.') d.set(at, y + j, row[i] === 'K' ? '#43571a' : '#e6ff66');
      }
    });
}

/** The things in the forest. They show themselves as the fire dies. */
export function drawEyes(d: Surface, t: number, danger: number, caught: number | null) {
  WATCHERS.forEach(([x, y, size, from], i) => {
    if (danger <= from) return;
    const blink = (t + hsh(i, 1) * 5) % (2.6 + hsh(i, 2) * 3) < 0.16;
    const open = blink ? 0 : Math.min(1, (danger - from) * 6);
    const spot = AROUND_TENT[i % 2 ? (i - 1) / 2 : AROUND_TENT.length];
    if (caught === null || !spot) return eyes(d, x, y, size, open);
    const k = Math.min(1, Math.max(0, (caught - 1.4 - i * 0.08) / 2.2));
    const near = k * k * (3 - 2 * k);
    eyes(
      d,
      Math.round(x + (TENT.x + spot[0] - x) * near),
      Math.round(y + (TENT.y + spot[1] - y) * near),
      size === 1 ? (k > 0.5 ? 2 : 1) : size,
      open,
    );
  });
}
