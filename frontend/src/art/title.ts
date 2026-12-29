import { cached, clamp, dither, hex, Layer, limb, outline, stamp } from './draw';

type Point = [x: number, y: number];
/** Each letter as the lines a fat brush would follow. */
const LETTERS: Record<string, Point[][]> = {
  C: [
    [
      [20, 9],
      [16, 4],
      [9, 4],
      [4, 9],
      [4, 22],
      [9, 27],
      [16, 27],
      [20, 22],
    ],
  ],
  U: [
    [
      [4, 4],
      [4, 21],
      [9, 27],
      [15, 27],
      [20, 21],
      [20, 4],
    ],
  ],
  B: [
    [
      [4, 4],
      [4, 27],
      [15, 27],
      [20, 21],
      [15, 15],
      [4, 15],
    ],
    [
      [4, 4],
      [14, 4],
      [18, 9],
      [14, 15],
    ],
  ],
  Y: [
    [
      [4, 4],
      [12, 16],
      [12, 27],
    ],
    [
      [20, 4],
      [12, 16],
    ],
  ],
};
const NAME = 'CUBBY';
const BRUSH = 3.7;
/** From the start of one letter to the start of the next. */
const NEXT = 28;
const WIDE = NAME.length * NEXT - 3;
/** How high the letters are, without the edge under them. */
export const TITLE_HIGH = 32;
/** Where Cubby lies: on top of the two Bs. */
export const TITLE_SEAT = { x: 14, y: -TITLE_HIGH + 1 };

const FACE = hex('#ffc53d');
const SHINE = hex('#ffe9a8');
const SIDE = hex('#c8691f');
const LINE = hex('#0a1220');
/** How far the letters stick out below. */
const THICK = 3;

const letters = cached(() => {
  const face = new Layer(WIDE + 4, TITLE_HIGH + THICK + 4, 2, 2);
  [...NAME].forEach((letter, n) => {
    for (const path of LETTERS[letter])
      path.slice(1).forEach(([x, y], i) => {
        const [fromX, fromY] = path[i];
        limb(face, [fromX + n * NEXT, fromY, BRUSH], [x + n * NEXT, y, BRUSH], { colors: [FACE] });
      });
  });
  const d = new Layer(face.w, face.h, WIDE / 2 + 2, TITLE_HIGH + 2);
  face.data.forEach((color, i) => {
    if (!color) return;
    for (let down = 1; down <= THICK; down++)
      if (!face.data[i + down * face.w]) d.data[i + down * face.w] = SIDE;
    d.data[i] = face.data[i - face.w] ? FACE : SHINE;
  });
  outline(d, LINE);
  return d;
});
/** How much of the drop it takes the letters to break up. They'd be in the way of the prompt. */
const GONE_BY = 0.35;
/** How many steps they break up in. */
const CRUMBS = 6;
const crumbled = cached((step) => {
  const whole = letters('');
  const d = new Layer(whole.w, whole.h, whole.ox, whole.oy);
  // In blocks of two by two, or it would look like a fade.
  whole.data.forEach((color, i) => {
    const x = (i % whole.w) >> 1;
    const y = Math.floor(i / whole.w) >> 1;
    if (dither(x, y) > Number(step) / CRUMBS) d.data[i] = color;
  });
  return d;
});
/** The name of the game in letters of honey. `y` is where they stand. */
export function drawTitle(d: Layer, y: number, drop = 0) {
  const step = Math.ceil(clamp(drop / GONE_BY) * CRUMBS);
  if (step < CRUMBS) stamp(d, crumbled(String(step)), 0, y);
}
