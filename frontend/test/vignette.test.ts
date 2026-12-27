import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { drawVignette } from '../src/art/vignette';

/** How much light is left across the picture, from 0 to 1. */
function light(fire: number, dawn = 0) {
  const layer = new Layer(180, 300, 90, 205);
  layer.data.fill(0xffffffff);
  drawVignette(layer, { fire, dawn });
  const at = (x: number, y: number) => (layer.data[y * layer.w + x] & 255) / 255;
  const all = layer.data.reduce((sum, color) => sum + (color & 255) / 255, 0);
  return { fire: at(90, 205), corner: at(0, 0), all: all / layer.data.length };
}

test('the edges are darker than the fire', () => {
  const { fire, corner } = light(1);
  expect(fire).toBe(1);
  expect(corner).toBeLessThan(0.6);
});

test('the dark closes in as the fire dies, and lifts in the morning', () => {
  expect(light(0.5).all).toBeLessThan(light(1).all);
  expect(light(0.05).all).toBeLessThan(light(0.5).all);
  expect(light(0.5, 1).all).toBeGreaterThan(light(0.5).all);
});
