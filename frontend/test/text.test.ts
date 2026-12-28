import { expect, test } from 'vitest';
import type { Rarity } from '../../shared/api';
import { NIGHT_SECONDS } from '../../shared/rules';
import { countFood, outlastedText, pointsRows, shareText, timeOfDay } from '../src/text';

const score = { total: 0, survived: 0, early: 0, secondsLeft: 0 };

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
  expect(outlastedText({ seconds: 1, outlasted: 0, basis: 'today', rarities: [], score })).toBe(
    'You outlasted 0% of campers today',
  );
  expect(outlastedText({ seconds: 1, outlasted: 5, basis: 'all', rarities: [], score })).toBe(
    'You outlasted 5% of campers so far',
  );
});

test('each rarity is called after a food', () => {
  expect([countFood('common', 1), countFood('common', 3)]).toEqual(['1 berry', '3 berries']);
  expect([countFood('uncommon', 1), countFood('uncommon', 2)]).toEqual(['1 acorn', '2 acorns']);
  expect([countFood('rare', 2), countFood('legendary', 2)]).toEqual(['2 salmon', '2 honey']);
});

test('the points are broken down by rarity and bonus', () => {
  const lost = { seconds: 40, outlasted: null, basis: 'none' as const };
  const rarities: Rarity[] = ['common', 'rare', 'common'];
  const rows = pointsRows({ ...lost, rarities, score: { ...score, total: 170 } });
  expect(rows.map(({ text, points }) => [text, points])).toEqual([
    ['2 berries', '60'],
    ['1 salmon', '110'],
  ]);
  const won = { total: 1730, survived: 300, early: 1260, secondsLeft: 126 };
  const bonuses = pointsRows({ ...lost, rarities, score: won }).slice(2);
  expect(bonuses.map(({ text, points }) => [text, points])).toEqual([
    ['Survived', '300'],
    ['Won 126s early', '1,260'],
  ]);
});

test('sharing shows ten logs to a row and a link, and gives away no times', () => {
  const link = 'https://last.fire';
  const rarities: Rarity[] = [...Array<Rarity>(10).fill('common'), 'uncommon', 'rare'];
  expect(
    shareText('2026-12-28', { seconds: 23, outlasted: 42, basis: 'today', rarities, score }, link),
  ).toBe(
    `Last Fire 2026-12-28\nMy fire went out before sunrise and outlasted 42% of campers.\n${'🫐'.repeat(10)}\n🌰🐟\n${link}`,
  );
  // No percentage without other players
  const alone = { seconds: NIGHT_SECONDS, outlasted: null, basis: 'none', rarities: [] } as const;
  expect(shareText('2026-12-28', { ...alone, rarities: [], score }, link)).toBe(
    `Last Fire 2026-12-28\nMy bear survived the night 🌅.\n${link}`,
  );
});
