import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { drawTitle } from '../src/art/title';

/** The highest row with any of the title in it, between two columns. */
function topOf(give: number, from: number, to: number) {
  const d = new Layer(150, 50, 75, 42);
  drawTitle(d, 0, give);
  return Math.floor(
    d.data.findIndex((color, i) => color > 0 && i % d.w >= from && i % d.w < to) / d.w,
  );
}

test('only the letters under Cubby give when he crouches', () => {
  expect(topOf(2, 66, 120)).toBe(topOf(0, 66, 120) + 2);
  expect(topOf(2, 0, 60)).toBe(topOf(0, 0, 60));
});
