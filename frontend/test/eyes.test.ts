import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { drawEyes } from '../src/art/eyes';

const WIDTH = 180;
const BLACK = 0xff000000;
function eyes(danger: number, t = 5, caught: number | null = null) {
  const layer = new Layer(WIDTH, 250, 90, 150);
  layer.data.fill(BLACK);
  drawEyes(layer, { t, danger, caught, width: WIDTH });
  return [...layer.data].filter((color) => color !== BLACK);
}
/** Averaged over a while, because they blink. */
const average = (measure: (colors: number[]) => number, danger: number) => {
  let sum = 0;
  for (let t = 0; t < 40; t++) sum += measure(eyes(danger, t));
  return sum / 40;
};
const light = (color: number) => (color & 255) + ((color >> 8) & 255) + ((color >> 16) & 255);

test('a big fire leaves two faint pairs of eyes at most', () => {
  for (let t = 0; t < 40; t++) {
    const colors = eyes(0, t);
    expect(colors.length).toBeLessThanOrEqual(12);
    for (const color of colors) expect(light(color)).toBeLessThan(255);
  }
});

test('more eyes open, and shine brighter, as the fire dies', () => {
  const steps = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const pixels = steps.map((danger) => average((colors) => colors.length, danger));
  const shine = steps.map((danger) =>
    average((colors) => colors.reduce((sum, color) => sum + light(color), 0), danger),
  );
  for (let i = 1; i < steps.length; i++) {
    expect(pixels[i]).toBeGreaterThan(pixels[i - 1]);
    expect(shine[i]).toBeGreaterThan(shine[i - 1]);
  }
});

test('they are only ever little eyes', () => {
  // Even all of them together cover a tiny part of the scene.
  expect(eyes(1, 5, 10).length).toBeLessThan(WIDTH * 250 * 0.015);
});

test('more of them surround the camp once the fire is out', () =>
  expect(eyes(1, 5, 10).length).toBeGreaterThan(eyes(1, 5, 0).length));
