import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { drawScore } from '../src/art/score';

test('the score is in the middle, however long it is', () => {
  for (const score of ['0', '740', '1,840', '2,310']) {
    const d = new Layer(200, 60, 100, 50);
    drawScore(d, score, true, () => 0);
    const columns = [...Array(d.w).keys()].filter((x) => d.data.some((c, i) => c && i % d.w === x));
    const middle = (columns[0] + columns.at(-1)! + 1) / 2;
    expect(Math.abs(middle - d.ox)).toBeLessThan(1);
  }
});
