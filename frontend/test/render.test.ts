import { expect, test } from 'vitest';
import { riseAt } from '../src/art/ending';
import { cameraAt, GUIDE_FOR, OPENING_FOR } from '../src/art/opening';
import { renderScene } from '../src/art/render';
import type { SceneView } from '../src/art/view';

const playing: SceneView = {
  t: 3,
  fire: 1,
  leap: 0,
  honeys: [],
  bees: null,
  happy: false,
  night: 0,
  dawn: 0,
  danger: 0,
  ending: null,
  sparks: [],
};
const views: Record<string, SceneView> = {
  playing,
  honey: { ...playing, leap: 1.35, honeys: [0.3], bees: 1.5, happy: true },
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

test('the camera goes up to the score without leaving a gap', () => {
  const { w, h, x, y: from } = screens['phone on its side'];
  for (const [view, won] of [
    [views.sunrise, true],
    [views['fire out'], false],
  ] as const)
    for (let age = 0; age < 3; age += 0.1) {
      const finale = { won, score: '12,480', age, foot: 115, grass: h - 28, from, to: 273 };
      const data = new Uint32Array(w * h);
      renderScene(data, { w, h, x, y: Math.round(riseAt(finale)) }, view, null, finale);
      expect(data.every((color) => color >>> 24 === 255)).toBe(true);
    }
});

test('the camera comes down from the title without leaving a gap', () => {
  const { w, h, x, y: down } = screens['tall phone'];
  const up = h + 47;
  // Straight from the title, and from How to play.
  for (const guide of [0, 0.4, 0.8, GUIDE_FOR])
    for (let age = 0; age < OPENING_FOR; age += 0.1) {
      const opening = { y: 160 - up, age, up, down, guide, rest: 129, words: 260 };
      const data = new Uint32Array(w * h);
      renderScene(data, { w, h, x, y: Math.round(cameraAt(opening)) }, playing, opening);
      expect(data.every((color) => color >>> 24 === 255)).toBe(true);
    }
});
