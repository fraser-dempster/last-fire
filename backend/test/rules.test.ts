import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rarity } from '../../shared/api.ts';
import { burnTime, fireAt, MAX_SECONDS, type Log } from '../../shared/rules.ts';

const every = (gap: number, rarity: Rarity): Log[] =>
  Array.from({ length: 1000 }, (_, i) => ({ at: i * gap, rarity }));

test('an untouched fire lasts ten seconds', () => assert.equal(burnTime([]), 10));

test('a log adds its seconds', () => {
  assert.equal(burnTime([{ at: 5, rarity: 'common' }]), 13);
  // 5 left + 8 = 13, burning 10 before the first speed-up and 3 at 1.25x after it.
  assert.equal(burnTime([{ at: 5, rarity: 'rare' }]), 15 + 3 / 1.25);
});

test('the fire can only hold so much', () =>
  assert.equal(fireAt([{ at: 0, rarity: 'rare' }], 0).fuel, MAX_SECONDS));

test('a log that lands after the fire is out changes nothing', () =>
  assert.equal(burnTime([{ at: 11, rarity: 'rare' }]), 10));

test('every run ends, even a perfect one', () => {
  const excellent = burnTime(every(3, 'rare'));
  const bot = burnTime(every(1.5, 'rare'));
  assert.ok(excellent > 90 && excellent < 200, `excellent lasted ${excellent}`);
  assert.ok(bot < 360, `bot lasted ${bot}`);
});
