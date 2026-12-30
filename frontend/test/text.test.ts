import { expect, test } from 'vitest';
import type { Rarity } from '../../shared/api';
import { NIGHT_SECONDS } from '../../shared/rules';
import {
  nightText,
  countFood,
  foodRows,
  headlineFor,
  outlastedText,
  shareText,
  spokenResult,
  timeOfDay,
} from '../src/text';

const score = { total: 0, survived: 0, early: 0 };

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

test('the percentage reads the same whoever it compares with', () => {
  expect(outlastedText({ seconds: 1, outlasted: 0, basis: 'today', rarities: [], score })).toBe(
    'You did better than 0% of campers',
  );
  expect(outlastedText({ seconds: 1, outlasted: 5, basis: 'all', rarities: [], score })).toBe(
    'You did better than 5% of campers',
  );
});

test('each rarity is called after a food', () => {
  expect([countFood('common', 1), countFood('common', 3)]).toEqual(['1 berry', '3 berries']);
  expect([countFood('uncommon', 1), countFood('uncommon', 2)]).toEqual(['1 acorn', '2 acorns']);
  expect([countFood('rare', 2), countFood('legendary', 2)]).toEqual(['2 salmon', '2 honey']);
});

test('screen readers hear the score and everything that adds up to it', () => {
  const rarities: Rarity[] = ['common', 'rare', 'common'];
  expect(foodRows(rarities)).toEqual([
    { rarity: 'common', count: 2 },
    { rarity: 'rare', count: 1 },
  ]);
  const won = { total: 1060, survived: 300, early: 590 };
  expect(
    spokenResult({ seconds: 90, outlasted: null, basis: 'none', rarities, score: won }),
  ).toEqual([
    '1,060 points',
    '2 berries',
    '1 salmon',
    'Bonus: Survived the night, 300 points',
    'Bonus: Finished early, 590 points',
    'You’re the first camper here!',
    'See you at tomorrow’s fire.',
  ]);
  expect(spokenResult({ seconds: 20, outlasted: 0, basis: 'all', rarities: [], score })).toEqual([
    'Your bear is warm in the tent.',
    '0 points',
    'You did better than 0% of campers',
    'Rekindle it tomorrow.',
  ]);
});

test('sharing shows ten logs to a row and a link, and gives away no times', () => {
  const link = 'https://last.fire';
  const rarities: Rarity[] = [...Array<Rarity>(10).fill('common'), 'uncommon', 'rare'];
  expect(
    shareText('2026-12-28', { seconds: 23, outlasted: 42, basis: 'today', rarities, score }, link),
  ).toBe(
    `Cubby 2026-12-28\nMy fire went out before sunrise and did better than 42% of campers.\n${'🫐'.repeat(10)}\n🌰🐟\n${link}`,
  );
  // No percentage without other players
  const alone = { seconds: NIGHT_SECONDS, outlasted: null, basis: 'none', rarities: [] } as const;
  expect(shareText('2026-12-28', { ...alone, rarities: [], score }, link)).toBe(
    `Cubby 2026-12-28\nMy bear survived the night 🌅.\n${link}`,
  );
});

test('the night is written as a short date', () => {
  expect(nightText('2026-12-31')).toBe('31 Dec');
  expect(nightText('2027-01-01')).toBe('1 Jan');
});

test('the headline goes by the result once it is there', () => {
  const lost = { seconds: 20, outlasted: null, basis: 'none' as const, rarities: [], score };
  expect(headlineFor('playing', null, false)).toBeNull();
  expect(headlineFor('won', null, true)).toBe('Your fire will last!');
  expect(headlineFor('finishing', null, true)).toBe('The sun is up!');
  expect(headlineFor('finishing', null, false)).toBe('The fire is out');
  expect(headlineFor('over', lost, false)).toBe('The fire went out');
  expect(headlineFor('over', { ...lost, seconds: NIGHT_SECONDS }, false)).toBe(
    'You survived the night!',
  );
});
