import { expect, test } from 'vitest';
import { findAnswer, toKey } from '../src/match.ts';

/** Each spelling is its own answer, so a test can say which one was found. */
const list = (...spellings: string[]) => new Map(spellings.map((text, i) => [toKey(text), i]));

test('a typo has to get the first letter right', () => {
  const keys = list('nettle', 'pineapple', 'money');
  for (const text of ['kettle', 'my pineapple', 'honey'])
    expect(findAnswer(text, keys), text).toBeUndefined();
  expect(findAnswer('netle', keys)).toBe(0);
  expect(findAnswer('pinapple', keys)).toBe(1);
});

test('ruling out a spelling does not settle a tie', () => {
  // One letter from both, so it stays unclear which was meant.
  expect(findAnswer('scable', list('scabble', 'cable'))).toBeUndefined();
});

test('short words have to be spelled right', () => {
  const keys = list('garden pot', 'sea urchin', 'ice cream cone');
  for (const text of ['garden pan', 'garden pen', 'sky urchin'])
    expect(findAnswer(text, keys), text).toBeUndefined();
  expect(findAnswer('graden pot', keys)).toBe(0);
  expect(findAnswer('sea urchn', keys)).toBe(1);
  expect(findAnswer('ice craem cone', keys)).toBe(2);
});

test('five-letter words can have letters swapped, missing or added, but not changed', () => {
  const keys = list('bread', 'cloud', 'spear');
  for (const text of ['break', 'clout', 'smear'])
    expect(findAnswer(text, keys), text).toBeUndefined();
  expect(findAnswer('braed', keys)).toBe(0);
  expect(findAnswer('clodu', keys)).toBe(1);
  expect(findAnswer('speear', keys)).toBe(2);
});
