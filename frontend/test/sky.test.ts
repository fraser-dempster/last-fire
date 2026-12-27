import { expect, test } from 'vitest';
import { cloud } from '../src/art/sky';

test('no cloud is cut off in a straight line', () => {
  for (let c = 0; c < 40; c++) {
    const { data, w, h } = cloud(String(c));
    expect(data.some((step) => step > 0)).toBe(true);
    data.forEach((step, i) => {
      const x = i % w;
      const y = Math.floor(i / w);
      if (!x || !y || x === w - 1 || y === h - 1) expect(step).toBe(0);
    });
  }
});
