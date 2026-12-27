import { expect, test } from 'vitest';
import { NIGHT_SECONDS } from '../../shared/rules';
import { formatTime, outlastedText, shareText, timeOfDay } from '../src/text';

test('times are shown as minutes and seconds', () => {
  expect(formatTime(0)).toBe('0:00');
  expect(formatTime(9.99)).toBe('0:09');
  expect(formatTime(125)).toBe('2:05');
});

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
  expect(outlastedText({ seconds: 1, outlasted: 0, basis: 'today' })).toBe(
    'You outlasted 0% of campers today',
  );
  expect(outlastedText({ seconds: 1, outlasted: 5, basis: 'all' })).toBe(
    'You outlasted 5% of campers so far',
  );
});

test('sharing shows ten logs to a row, and no percentage without other players', () => {
  const rarities = [...Array(10).fill('common'), 'uncommon', 'rare'];
  expect(shareText('2026-12-28', { seconds: 23, outlasted: 42, basis: 'today' }, rarities)).toBe(
    `Last Fire 2026-12-28\nMy bear lasted 0:23 and outlasted 42% of campers.\n${'🟫'.repeat(10)}\n🟧🟨`,
  );
  expect(
    shareText('2026-12-28', { seconds: NIGHT_SECONDS, outlasted: null, basis: 'none' }, []),
  ).toBe('Last Fire 2026-12-28\nMy bear survived the night 🌅.');
  expect(shareText('2026-12-28', { seconds: 23, outlasted: null, basis: 'none' }, [])).toBe(
    'Last Fire 2026-12-28\nMy bear lasted 0:23.',
  );
});
