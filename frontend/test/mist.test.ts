import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { drawMist } from '../src/art/monsters';

const WIDTH = 180;
const BLACK = 0xff000000;
function mist(danger: number) {
  const layer = new Layer(WIDTH, 250, 90, 150);
  layer.data.fill(BLACK);
  drawMist(layer, { t: 5, danger, width: WIDTH });
  return layer;
}
/** How far in from the edges it has come. */
const reach = (danger: number) =>
  mist(danger).data.reduce((most, color, i) => {
    const x = i % WIDTH;
    return color === BLACK ? most : Math.max(most, Math.min(x, WIDTH - 1 - x) + 1);
  }, 0);

test('the mist comes in from the edges a little at a time', () => {
  expect(reach(0)).toBe(0);
  for (let i = 1; i <= 20; i++) {
    const further = reach(i / 20) - reach((i - 1) / 20);
    expect(further).toBeGreaterThanOrEqual(0);
    expect(further).toBeLessThan(WIDTH / 15);
  }
});

test('the mist slides in without changing shape', () => {
  const early = mist(0.4);
  const late = mist(0.8);
  const moved = Math.round(81 * 0.8) - Math.round(81 * 0.4);
  // The bank at the front, on the left
  for (let y = 175; y < 200; y++)
    for (let x = 0; x < 30; x++)
      expect(late.data[y * WIDTH + x + moved]).toBe(early.data[y * WIDTH + x]);
});
