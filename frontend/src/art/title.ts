import { cached, hex, Layer, limb, outline, stamp } from './draw';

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

/** One letter, by its place in the name. Its foot is in the middle. */
const letter = cached((n) => {
  const face = new Layer(NEXT + 2, TITLE_HIGH + THICK + 4, 2, 2);
  for (const path of LETTERS[NAME[Number(n)]])
    path.slice(1).forEach(([x, y], i) => {
      const [fromX, fromY] = path[i];
      limb(face, [fromX, fromY, BRUSH], [x, y, BRUSH], { colors: [FACE] });
    });
  const d = new Layer(face.w, face.h, NEXT / 2, TITLE_HIGH + 2);
  face.data.forEach((color, i) => {
    if (!color) return;
    for (let down = 1; down <= THICK; down++)
      if (!face.data[i + down * face.w]) d.data[i + down * face.w] = SIDE;
    d.data[i] = face.data[i - face.w] ? FACE : SHINE;
  });
  outline(d, LINE);
  return d;
});
/** The name of the game in letters of honey. `y` is where they stand, and `give` how far the two
 * under Cubby are pushed down. */
export function drawTitle(d: Layer, y: number, give = 0) {
  [...NAME].forEach((name, n) =>
    stamp(d, letter(String(n)), n * NEXT + 12 - WIDE / 2, y + (name === 'B' ? give : 0)),
  );
}
