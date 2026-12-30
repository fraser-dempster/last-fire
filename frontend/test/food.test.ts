import { expect, test } from 'vitest';
import { RARITIES } from '../../shared/rules';
import { foodPicture } from '../src/art/food';

test('each rarity has its own food', () => {
  const pictures = RARITIES.map((rarity) => foodPicture(rarity).data.join());
  expect(new Set(pictures).size).toBe(RARITIES.length);
});

test('every food stands on the bottom of its square, in the middle', () => {
  for (const rarity of RARITIES) {
    const { data, w, h } = foodPicture(rarity);
    const columns = [...Array(w).keys()].filter((x) => data.some((c, i) => c && i % w === x));
    expect(columns[0] + columns.at(-1)!).toBe(w - 1);
    expect(data.subarray((h - 1) * w).some(Boolean)).toBe(true);
  }
});
