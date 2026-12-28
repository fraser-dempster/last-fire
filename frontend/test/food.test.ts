import { expect, test } from 'vitest';
import { RARITIES } from '../../shared/rules';
import { flamePicture, foodPicture } from '../src/art/food';

test('each rarity has its own food', () => {
  const pictures = RARITIES.map((rarity) => foodPicture(rarity).data.join());
  expect(new Set(pictures).size).toBe(RARITIES.length);
});

test('the rarer the answer, the bigger the flame', () => {
  const sizes = RARITIES.map((rarity) => flamePicture(rarity).data.filter(Boolean).length);
  expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
  expect(new Set(sizes).size).toBe(RARITIES.length);
});
