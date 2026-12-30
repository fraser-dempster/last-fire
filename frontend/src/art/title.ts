import { cached, hex, Layer, limb, outline, stamp } from './draw';

export type Point = [x: number, y: number];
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

/** The front of a letter, the light along its top and the edge under it. */
export const GOLD = { face: hex('#ffc53d'), shine: hex('#ffe9a8'), side: hex('#c8691f') };
const LINE = hex('#0a1220');
/** How far the letters stick out below. */
const THICK = 3;

/** One fat letter, `wide` with the gap after it. Its foot is in the middle. */
export function fatLetter(paths: Point[][], wide: number, { face, shine, side } = GOLD) {
  const flat = new Layer(wide + 2, TITLE_HIGH + THICK + 6, 2, 2);
  for (const path of paths)
    path.slice(1).forEach(([x, y], i) => {
      const [fromX, fromY] = path[i];
      limb(flat, [fromX, fromY, BRUSH], [x, y, BRUSH], { colors: [face] });
    });
  const d = new Layer(flat.w, flat.h, wide / 2, TITLE_HIGH + 2);
  flat.data.forEach((color, i) => {
    if (!color) return;
    for (let down = 1; down <= THICK; down++)
      if (!flat.data[i + down * flat.w]) d.data[i + down * flat.w] = side;
    d.data[i] = flat.data[i - flat.w] ? face : shine;
  });
  outline(d, LINE);
  return d;
}
/** One letter, by its place in the name. */
const letter = cached((n) => fatLetter(LETTERS[NAME[Number(n)]], NEXT));
/** The name of the game in letters of honey. `y` is where they stand, and `give` how far the two
 * under Cubby are pushed down. */
export function drawTitle(d: Layer, y: number, give = 0) {
  [...NAME].forEach((name, n) =>
    stamp(d, letter(String(n)), n * NEXT + 12 - WIDE / 2, y + (name === 'B' ? give : 0)),
  );
}
