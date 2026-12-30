import { hex, Layer } from './draw';

const LINE = hex('#ffc873');
const CAMERA = `
.#########.
#.........#
#.......#.#
#...###...#
#..#...#..#
#..#...#..#
#..#...#..#
#...###...#
#.........#
#.........#
.#########.`;

/** A small camera, for the way to our photos. */
export const cameraPicture = (() => {
  const rows = CAMERA.trim().split('\n');
  const d = new Layer(rows[0].length, rows.length);
  rows.forEach((row, y) => [...row].forEach((dot, x) => dot === '#' && d.set(x, y, LINE)));
  return d;
})();
