import { expect, test } from 'vitest';
import {
  difficultyOf,
  draw,
  nextEmptyDay,
  stillNeeded,
  type Difficulty,
} from '../src/difficulty.ts';

// Monday 4 January 2027 to Sunday 10 January.
const week = (...difficulties: Difficulty[]) =>
  difficulties.map((difficulty, i) => ({ date: `2027-01-0${i + 4}`, difficulty }));

test('more common answers make a prompt easier', () => {
  expect([30, 25, 24, 12, 11].map(difficultyOf)).toEqual([
    'easy',
    'easy',
    'medium',
    'medium',
    'hard',
  ]);
});

test('the last prompt of a week is whichever is left', () => {
  const planned = week('hard', 'medium', 'easy', 'medium', 'easy', 'medium');
  const needed = stillNeeded(planned, '2027-01-10');
  expect(needed).toEqual({ easy: 0, medium: 1, hard: 0 });
  expect(draw(needed)).toBe('medium');
});

test('a new week starts on Monday with everything needed', () => {
  expect(stillNeeded(week('hard', 'easy'), '2027-01-11')).toEqual({ easy: 2, medium: 4, hard: 1 });
  expect(stillNeeded(week('hard', 'easy'), '2027-01-03')).toEqual({ easy: 2, medium: 4, hard: 1 });
});

test('a week always ends up with two easy, four medium and one hard', () => {
  const planned: ReturnType<typeof week> = [];
  for (
    let day = nextEmptyDay(planned, '2027-01-03');
    day;
    day = nextEmptyDay(planned, '2027-01-03')
  )
    planned.push({ date: day, difficulty: draw(stillNeeded(planned, day)) });
  expect(planned.map(({ difficulty }) => difficulty).sort()).toEqual([
    ...['easy', 'easy', 'hard', 'medium', 'medium', 'medium', 'medium'],
  ]);
});

test('each prompt still needed is equally likely', () => {
  const all = { easy: 2, medium: 4, hard: 1 };
  const picks = Array.from({ length: 7 }, (_, i) => draw(all, () => i / 7));
  expect(picks).toEqual(['easy', 'easy', 'medium', 'medium', 'medium', 'medium', 'hard']);
});

test('the next empty day is the first gap within a week', () => {
  const planned = week('easy', 'medium').concat({ date: '2027-01-07', difficulty: 'hard' });
  expect(nextEmptyDay(planned, '2027-01-03')).toBe('2027-01-06');
  expect(nextEmptyDay([], '2026-12-31')).toBe('2027-01-01');
});
