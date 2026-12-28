import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { drawEyes } from '../src/art/eyes';

const WIDTH = 180;
const BLACK = 0xff000000;
function eyes(danger: number, t = 5) {
  const layer = new Layer(WIDTH, 250, 90, 150);
  layer.data.fill(BLACK);
  drawEyes(layer, { t, danger, width: WIDTH });
  return [...layer.data].filter((color) => color !== BLACK);
}
/** Averaged over a while, because they blink. */
const average = (measure: (colors: number[]) => number, danger: number) => {
  let sum = 0;
  for (let t = 0; t < 40; t++) sum += measure(eyes(danger, t));
  return sum / 40;
};
const light = (color: number) => (color & 255) + ((color >> 8) & 255) + ((color >> 16) & 255);

/** Brighter than the glow around any pair, so only the eyes themselves. */
const only = (colors: number[], glow: number) => colors.filter((color) => light(color) > glow);

test('a big fire leaves two faint pairs of eyes at most', () => {
  for (let t = 0; t < 40; t++) {
    const colors = eyes(0, t);
    expect(only(colors, 60).length).toBeLessThanOrEqual(12);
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
  expect(only(eyes(1, 5), 128).length).toBeLessThan(WIDTH * 250 * 0.015);
});

test('each pair has a soft glow of its own color', () => {
  const layer = new Layer(WIDTH, 250, 90, 150);
  layer.data.fill(BLACK);
  drawEyes(layer, { t: 5, danger: 1, width: WIDTH });
  /** The red, green and blue of the glow around the pair at (x, y). */
  const glow = (x: number, y: number) => {
    const sum = [0, 0, 0];
    for (let j = -5; j <= 5; j++)
      for (let i = -7; i <= 7; i++) {
        const color = layer.get(x + i, y + j);
        if (light(color) > 128) continue;
        sum.forEach((_, n) => (sum[n] += (color >> (n * 8)) & 255));
      }
    return sum;
  };
  const [limeRed, limeGreen, limeBlue] = glow(-72, -58);
  expect(limeGreen).toBeGreaterThan(limeRed);
  expect(limeRed).toBeGreaterThan(limeBlue * 2);
  const [red, green, blue] = glow(-83, -34);
  expect(red).toBeGreaterThan(green * 2);
  expect(green).toBeGreaterThan(blue);
});

test('they leave the dark around the tent to the bear', () => {
  const layer = new Layer(WIDTH, 250, 90, 150);
  for (let t = 0; t < 40; t++) {
    layer.data.fill(BLACK);
    drawEyes(layer, { t, danger: 1, width: WIDTH });
    for (let y = -58; y <= -12; y++)
      for (let x = 30; x <= 76; x++) expect(layer.get(x, y) >>> 0).toBe(BLACK);
  }
});
