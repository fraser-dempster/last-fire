import { expect, test } from 'vitest';
import type { Rarity } from '../../shared/api';
import { NIGHT_SECONDS } from '../../shared/rules';
import { outlastedText, shareText, timeOfDay } from '../src/text';

test('each hour has a time of day', () => {
  expect([4, 5, 9, 10, 15, 16, 19, 20].map(timeOfDay)).toEqual([
    'Night',
    'Dawn',
    'Dawn',
    'Midday',
    'Midday',
    'Dusk',
    'Dusk',
    'Night',
  ]);
});

test('the percentage says who it compares with', () => {
  expect(outlastedText({ seconds: 1, outlasted: 0, basis: 'today', rarities: [] })).toBe(
    'You outlasted 0% of campers today',
  );
  expect(outlastedText({ seconds: 1, outlasted: 5, basis: 'all', rarities: [] })).toBe(
    'You outlasted 5% of campers so far',
  );
});

test('sharing shows ten logs to a row and a link, and gives away no times', () => {
  const link = 'https://last.fire';
  const rarities: Rarity[] = [...Array<Rarity>(10).fill('common'), 'uncommon', 'rare'];
  expect(
    shareText('2026-12-28', { seconds: 23, outlasted: 42, basis: 'today', rarities }, link),
  ).toBe(
    `Last Fire 2026-12-28\nMy fire went out before sunrise and outlasted 42% of campers.\n${'🟫'.repeat(10)}\n🟧🟨\n${link}`,
  );
  // No percentage without other players
  const alone = { seconds: NIGHT_SECONDS, outlasted: null, basis: 'none', rarities: [] } as const;
  expect(shareText('2026-12-28', { ...alone, rarities: [] }, link)).toBe(
    `Last Fire 2026-12-28\nMy bear survived the night 🌅.\n${link}`,
  );
});
