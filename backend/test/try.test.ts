import { expect, test } from 'vitest';
import { tryWords } from '../src/try.ts';

test('words are sorted by what the game would do with them', () => {
  const file: Parameters<typeof tryWords>[0] = {
    prompt: 'x',
    answers: [
      { name: 'pin', aliases: ['drawing pin'], rarity: 'common' },
      { name: 'porcupine', rarity: 'uncommon' },
    ],
  };
  expect(tryWords(file, ['Drawing Pins', 'porcupin', 'my drawing pin'])).toEqual({
    listed: ['Drawing Pins'],
    typos: [{ text: 'porcupin', name: 'porcupine' }],
    missing: ['my drawing pin'],
  });
});
