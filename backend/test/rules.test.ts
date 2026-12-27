import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rarity } from '../../shared/api.ts';
import {
  burnTime,
  fireAt,
  MAX_SECONDS,
  NIGHT_SECONDS,
  RARITIES,
  SECONDS_ADDED,
  START_SECONDS,
  type Log,
} from '../../shared/rules.ts';

const every = (gap: number, rarity: Rarity): Log[] =>
  Array.from({ length: 1000 }, (_, i) => ({ at: i * gap, rarity }));

test('an untouched fire lasts its starting time', () => assert.equal(burnTime([]), START_SECONDS));

test('each level adds its seconds, and harder levels add more', () => {
  for (const rarity of RARITIES)
    assert.equal(burnTime([{ at: 20, rarity }]), START_SECONDS + SECONDS_ADDED[rarity]);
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
  assert.ok(burnTime(every(5, 'uncommon')) < NIGHT_SECONDS);
});
