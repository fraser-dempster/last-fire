import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { drawMist } from '../src/art/monsters';

const WIDTH = 180;
/** How much mist there is, and how far in from the edge it has come. */
function mist(danger: number) {
  const layer = new Layer(WIDTH, 250, 90, 150);
  layer.data.fill(0xff000000);
  drawMist(layer, { t: 5, danger, width: WIDTH });
  let amount = 0;
  let reach = 0;
  layer.data.forEach((color, i) => {
    if (color === 0xff000000) return;
    const x = i % WIDTH;
    amount += (color & 255) / 255;
    reach = Math.max(reach, Math.min(x, WIDTH - 1 - x));
  });
  return { amount, reach };
}

test('the mist creeps in from the edges instead of appearing', () => {
  expect(mist(0).amount).toBe(0);
  const steps = Array.from({ length: 21 }, (_, i) => mist(i / 20));
  const most = steps[20].amount;
  for (let i = 1; i < steps.length; i++) {
    expect(steps[i].reach).toBeGreaterThanOrEqual(steps[i - 1].reach);
    expect(steps[i].reach - steps[i - 1].reach).toBeLessThan(WIDTH / 10);
    expect(steps[i].amount - steps[i - 1].amount).toBeLessThan(most / 8);
  }
});
