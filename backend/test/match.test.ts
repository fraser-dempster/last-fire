import { expect, test } from 'vitest';
import { findAnswer, toKey } from '../src/match.ts';

/** Each spelling is its own answer, so a test can say which one was found. */
const list = (...spellings: string[]) => new Map(spellings.map((text, i) => [toKey(text), i]));

test('a typo has to get the first letter right', () => {
  const keys = list('nettle', 'pineapple', 'money');
  for (const text of ['kettle', 'my pineapple', 'honey'])
    expect(findAnswer(toKey(text), keys), text).toBeUndefined();
  expect(findAnswer(toKey('netle'), keys)).toBe(0);
  expect(findAnswer(toKey('pinapple'), keys)).toBe(1);
});

test('ruling out a spelling does not settle a tie', () => {
  // One letter from both, so it stays unclear which was meant.
  expect(findAnswer('scable', list('scabble', 'cable'))).toBeUndefined();
});
