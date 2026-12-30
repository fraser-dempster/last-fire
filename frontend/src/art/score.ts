import { cached, hex, stamp, type Layer } from './draw';
import { fatLetter, GOLD, type Point } from './title';

/** Moonlight, for when the fire went out. */
const SILVER = { face: hex('#a9c3cf'), shine: hex('#e6f1f2'), side: hex('#4f7186') };

/** Each number as the lines a fat brush would follow, like the letters of the title. */
const DIGITS: Record<string, Point[][]> = {
  0: [
    [
      [4, 10],
      [9, 4],
      [15, 4],
      [20, 10],
      [20, 21],
      [15, 27],
      [9, 27],
      [4, 21],
      [4, 10],
    ],
  ],
  1: [
    [
      [6, 9],
      [12, 4],
      [12, 27],
    ],
    [
      [5, 27],
      [19, 27],
    ],
  ],
  2: [
    [
      [4, 9],
      [9, 4],
      [15, 4],
      [20, 9],
      [20, 13],
      [4, 27],
      [20, 27],
    ],
  ],
  3: [
    [
      [4, 4],
      [20, 4],
      [12, 14],
      [16, 14],
      [20, 19],
      [20, 22],
      [15, 27],
      [8, 27],
      [4, 23],
    ],
  ],
  4: [
    [
      [16, 27],
      [16, 4],
      [4, 20],
      [21, 20],
    ],
  ],
  5: [
    [
      [20, 4],
      [5, 4],
      [5, 14],
      [15, 14],
      [20, 18],
      [20, 22],
      [15, 27],
      [8, 27],
      [4, 24],
    ],
  ],
  6: [
    [
      [18, 4],
      [11, 4],
      [4, 12],
      [4, 22],
      [9, 27],
      [15, 27],
      [20, 22],
      [20, 19],
      [15, 14],
      [9, 14],
      [4, 19],
    ],
  ],
  7: [
    [
      [4, 4],
      [20, 4],
      [10, 27],
    ],
  ],
  8: [
    [
      [12, 15],
      [6, 12],
      [6, 7],
      [9, 4],
      [15, 4],
      [18, 7],
      [18, 12],
      [12, 15],
      [20, 19],
      [20, 23],
      [15, 27],
      [9, 27],
      [4, 23],
      [4, 19],
      [12, 15],
    ],
  ],
  9: [
    [
      [6, 27],
      [13, 27],
      [20, 19],
      [20, 9],
      [15, 4],
      [9, 4],
      [4, 9],
      [4, 12],
      [9, 17],
      [15, 17],
      [20, 12],
    ],
  ],
  ',': [
    [
      [4, 25],
      [4, 28],
      [2, 31],
    ],
  ],
};
/** From the start of one to the start of the next. */
const wideOf = (digit: string) => (digit === ',' ? 12 : 26);
const digitPicture = cached((key) => {
  const [digit, metal] = key.split(' ');
  return fatLetter(DIGITS[digit], wideOf(digit), metal === 'gold' ? GOLD : SILVER);
});

const wideOfAll = (score: string) => [...score].reduce((wide, digit) => wide + wideOf(digit), 0);
/** How far the top of a number is to the right of its middle, like the 4's. */
function topOff(digit: string) {
  const points = DIGITS[digit].flat();
  const top = Math.min(...points.map(([, y]) => y));
  const across = points.filter(([, y]) => y === top).map(([x]) => x);
  return Math.round((Math.min(...across) + Math.max(...across)) / 2 - 12);
}
/** The middle of the top of the last number, from the middle of the screen. */
export const scoreEnd = (score: string) =>
  wideOfAll(score) / 2 - 2 - wideOf('0') / 2 + topOff(score.at(-1)!);

/** The score in the letters of the title. `footOf` says how far down each one stands, by its place. */
export function drawScore(d: Layer, score: string, won: boolean, footOf: (n: number) => number) {
  const digits = [...score];
  // Each picture has more room on its left than on its right.
  let x = -wideOfAll(score) / 2 - 2;
  digits.forEach((digit, n) => {
    const half = wideOf(digit) / 2;
    stamp(d, digitPicture(`${digit} ${won ? 'gold' : 'silver'}`), x + half, footOf(n));
    x += half * 2;
  });
}
