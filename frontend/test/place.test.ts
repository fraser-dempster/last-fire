import { expect, test } from 'vitest';
import { fitScene, measureSpace, placeScore } from '../src/components/place';

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, bottom: top + height }) as DOMRect;
const phone = (height: number) =>
  measureSpace(rect(0, 0, 390, height), rect(14, 344, 362, 90), 0, null);

test('an art pixel is always a whole number of screen pixels', () => {
  for (const dpr of [1, 1.5, 2, 2.625, 3])
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [1024, 1366],
      [3440, 1440],
    ]) {
      const room = measureSpace(rect(0, 0, width, height), rect(0, 400, width, 90), 0, null);
      const { size, w, h } = fitScene(room, dpr);
      expect(size * dpr).toBeCloseTo(Math.round(size * dpr), 9);
      expect(w * h).toBeLessThan(170_000);
    }
});

test('a keyboard makes the screen shorter, but turning a tablet starts again', () => {
  const box = (width: number, height: number) => rect(0, 0, width, height);
  const card = rect(0, 400, 800, 90);
  const full = measureSpace(box(820, 1180), card, 0, null);
  const typing = measureSpace(box(820, 760), card, 0, full);
  expect(typing.tallest).toBe(1180);
  expect(fitScene(typing, 2).size).toBe(fitScene(full, 2).size);
  expect(measureSpace(box(1180, 820), card, 0, typing).tallest).toBe(820);
});

test('the score stands over the panel, or beside it on a phone on its side', () => {
  const room = phone(844);
  const fit = fitScene(room, 3);
  expect(placeScore(room, fit, true).foot * fit.size).toBeLessThan(room.freeHeight);
  const side = measureSpace(rect(0, 0, 852, 393), rect(460, 12, 375, 369), 0, null);
  expect(side.beside).toBe(true);
  const sideFit = fitScene(side, 3);
  const { foot } = placeScore(side, sideFit, true);
  expect(foot).toBeGreaterThan(sideFit.h / 2);
  expect(foot).toBeLessThan(sideFit.h);
});
