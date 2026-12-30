import { expect, test } from 'vitest';
import { findClosest, printable, toKey } from '../src/match.ts';

/** Each spelling is its own answer. */
const list = (...spellings: string[]) => new Map(spellings.map((text, i) => [toKey(text), i]));

test('the closest spelling is a letter or two away', () => {
  const keys = list('hair brush', 'pineapple', 'spear', 'pin');
  expect(findClosest('hair brash', keys)).toBe('hairbrush');
  expect(findClosest('hiar brash', keys)).toBe('hairbrush');
  expect(findClosest('pineaple', keys)).toBe('pineapple');
  expect(findClosest('spaer', keys)).toBe('spear');
  for (const text of ['hair bows', 'pinaplle tree', 'pig', '?'])
    expect(findClosest(text, keys), text).toBeUndefined();
});

test('the first letter has to be right', () => {
  const keys = list('nettle', 'pineapple', 'money');
  for (const text of ['kettle', 'my pineapple', 'honey'])
    expect(findClosest(text, keys), text).toBeUndefined();
});

test('short words have to be spelled right', () => {
  const keys = list('garden pot', 'sea urchin');
  for (const text of ['garden pan', 'sky urchin'])
    expect(findClosest(text, keys), text).toBeUndefined();
  expect(findClosest('graden pot', keys)).toBe('gardenpot');
});

test('nothing is suggested when two answers are equally close', () => {
  expect(findClosest('speat', list('spear', 'spean'))).toBeUndefined();
  // Ruling out "cable" for its first letter doesn't settle it.
  expect(findClosest('scable', list('scabble', 'cable'))).toBeUndefined();
});

test('nothing a player typed can control the terminal', () => {
  expect(printable('café 🌵')).toBe('café 🌵');
  for (const sneaky of ['\u001b', '\n', '\u009b', '\u202e'])
    expect(printable(`a${sneaky}b`)).toBe('a\uFFFDb');
});
