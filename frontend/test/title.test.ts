import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { drawTitle } from '../src/art/title';

test('the title breaks up and is gone before the camera is down', () => {
  const left = [0, 0.1, 0.2, 0.4].map((drop) => {
    const d = new Layer(150, 50, 75, 42);
    drawTitle(d, 0, drop);
    return d.data.filter(Boolean).length;
  });
  for (let i = 1; i < left.length; i++) expect(left[i]).toBeLessThan(left[i - 1]);
  expect(left[3]).toBe(0);
});
