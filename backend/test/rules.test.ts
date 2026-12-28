import assert from 'node:assert/strict';
import { test } from 'vitest';
import type { Rarity } from '../../shared/api.ts';
import {
  burnTime,
  fireAt,
  MAX_SECONDS,
  NIGHT_SECONDS,
  RARITIES,
  scoreOf,
  SECONDS_ADDED,
  START_SECONDS,
  type Log,
} from '../../shared/rules.ts';

const every = (gap: number, rarity: Rarity): Log[] =>
  Array.from({ length: 1000 }, (_, i) => ({ at: i * gap, rarity }));

test('an untouched fire lasts its starting time', () => assert.equal(burnTime([]), START_SECONDS));

test('each level adds its seconds, and harder levels add more', () => {
  for (const rarity of RARITIES)
    assert.equal(burnTime([{ at: 10, rarity }]), START_SECONDS + SECONDS_ADDED[rarity]);
  const seconds = RARITIES.map((rarity) => SECONDS_ADDED[rarity]);
  assert.deepEqual(
    seconds,
    [...seconds].sort((a, b) => a - b),
  );
});

test('the fire can only hold so much', () => {
  const logs = every(0, 'legendary').slice(0, 10);
  assert.equal(fireAt(logs, 0).fuel, MAX_SECONDS);
});

test('a log that lands after the fire is out changes nothing', () =>
  assert.equal(burnTime([{ at: START_SECONDS + 1, rarity: 'legendary' }]), START_SECONDS));

test('the night ends at sunrise, even for a perfect run', () => {
  assert.equal(burnTime(every(1.5, 'legendary')), NIGHT_SECONDS);
  assert.equal(burnTime(every(5, 'rare')), NIGHT_SECONDS);
  assert.ok(burnTime(every(7, 'common')) < NIGHT_SECONDS);
});

test('a lost night scores its answers and no bonus', () => {
  const logs: Log[] = [
    { at: 1, rarity: 'common' },
    { at: 2, rarity: 'uncommon' },
    { at: 3, rarity: 'rare' },
    { at: 4, rarity: 'legendary' },
  ];
  assert.deepEqual(scoreOf(logs), { total: 400, survived: 0, early: 0, secondsLeft: 0 });
});

test('a won night adds a bonus, and more for each whole second left', () => {
  const at = (time: number, count: number) =>
    Array.from({ length: count }, (): Log => ({ at: time, rarity: 'legendary' }));
  // Enough to fill the fire, then up to 88 seconds, which is just too few.
  const almost = [...at(4, 5), ...at(35.4, 2)];
  assert.equal(scoreOf(almost).total, 7 * 200);
  // One more wins it with 54.6 seconds left.
  const score = scoreOf([...almost, ...at(35.4, 1)]);
  assert.deepEqual(score, { total: 8 * 200 + 840, survived: 300, early: 540, secondsLeft: 54 });
});
