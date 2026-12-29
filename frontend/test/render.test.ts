import { expect, test } from 'vitest';
import { renderScene } from '../src/art/render';
import type { SceneView } from '../src/art/view';

const playing: SceneView = {
  t: 3,
  fire: 1,
  flare: null,
  night: 0,
  dawn: 0,
  danger: 0,
  ending: null,
  sparks: [],
};
const views: Record<string, SceneView> = {
  playing,
  'fire dying': { ...playing, fire: 0.15, danger: 0.9, night: 0.5 },
  'fire out': { ...playing, fire: 0, danger: 1, ending: { kind: 'caught', age: 4 } },
  sunrise: { ...playing, fire: 0.55, dawn: 1, night: 1, ending: { kind: 'sunrise', age: 9 } },
};
const screens = {
  'small phone': { w: 160, h: 284, x: 80, y: 75 },
  'phone with its keyboard open': { w: 180, h: 130, x: 90, y: 62 },
  'tall phone': { w: 215, h: 466, x: 107, y: 230 },
  'phone on its side': { w: 422, h: 195, x: 114, y: 140 },
  computer: { w: 480, h: 287, x: 240, y: 150 },
};

for (const [screen, frame] of Object.entries(screens))
  test(`the scene covers a whole ${screen}`, () => {
    for (const view of Object.values(views)) {
      const data = new Uint32Array(frame.w * frame.h);
      renderScene(data, frame, view);
      expect(data.every((color) => color >>> 24 === 255)).toBe(true);
    }
  });

test('the camera comes down from the title without leaving a gap', () => {
  const { w, h, x, y } = screens['tall phone'];
  for (const drop of [0, 0.5, 1]) {
    const data = new Uint32Array(w * h);
    const camera = Math.round(h + 40 + (y - h - 40) * drop);
    renderScene(data, { w, h, x, y: camera }, playing, { y: 160 - h - 40, drop });
    expect(data.every((color) => color >>> 24 === 255)).toBe(true);
  }
});
