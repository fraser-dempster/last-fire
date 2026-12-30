import { expect, test } from 'vitest';
import { isDue, spotChanges } from '../src/game/pace';

test.each([30, 60, 90, 120])(
  'every drawing stays up equally long at %i refreshes a second',
  (rate) => {
    const drawn: number[] = [];
    for (let i = 0; i < rate * 10; i++) {
      // Up to a millisecond late, because browsers round the time.
      const now = (i * 1000) / rate + (i % 3) * 0.5;
      if (isDue(now, drawn.at(-1) ?? -Infinity)) drawn.push(now);
    }
    const refreshes = drawn.slice(1).map((now, i) => Math.round(((now - drawn[i]) * rate) / 1000));
    expect(new Set(refreshes)).toEqual(new Set([rate / 30]));
  },
);

test('the page is only told about things that changed', () => {
  const isNew = spotChanges();
  const drawn = [{ night: 1 }, { night: 1 }, { night: 2 }, { night: 2, words: ['cactus'] }];
  expect([...drawn, drawn[3]].map(isNew)).toEqual([true, false, true, true, false]);
});
