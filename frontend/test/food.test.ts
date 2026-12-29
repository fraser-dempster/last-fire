import { expect, test } from 'vitest';
import { RARITIES } from '../../shared/rules';
import { foodPicture } from '../src/art/food';

test('each rarity has its own food', () => {
  const pictures = RARITIES.map((rarity) => foodPicture(rarity).data.join());
  expect(new Set(pictures).size).toBe(RARITIES.length);
});
