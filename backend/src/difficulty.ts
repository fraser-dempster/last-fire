/** Works out which day needs a prompt next, and how hard it should be. */

/** Every week, Monday to Sunday, has this many of each, in a random order. */
const PER_WEEK = { easy: 2, medium: 4, hard: 1 };
export type Difficulty = keyof typeof PER_WEEK;
export const DIFFICULTIES = Object.keys(PER_WEEK) as Difficulty[];

const DAYS_AHEAD = 7;

/** The fewer answers everyone thinks of, the harder a prompt is to keep going with. */
export function difficultyOf(commonAnswers: number): Difficulty {
  if (commonAnswers >= 25) return 'easy';
  return commonAnswers >= 12 ? 'medium' : 'hard';
}

export interface Planned {
  date: string;
  difficulty: Difficulty;
}

/** The first day without a prompt, from tomorrow to a week ahead. */
export function nextEmptyDay(planned: Planned[], today: string): string | undefined {
  const taken = new Set(planned.map(({ date }) => date));
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i + 1));
  return days.find((day) => !taken.has(day));
}

/** How many of each difficulty the week around this date is still missing. */
export function stillNeeded(planned: Planned[], date: string): Record<Difficulty, number> {
  const needed = { ...PER_WEEK };
  for (const other of planned)
    if (other.date !== date && monday(other.date) === monday(date)) needed[other.difficulty]--;
  for (const difficulty of DIFFICULTIES) needed[difficulty] = Math.max(0, needed[difficulty]);
  return needed;
}

/** Picks one at random. Each prompt still needed is equally likely, so the order can't be guessed. */
export function draw(needed: Record<Difficulty, number>, random = Math.random): Difficulty {
  const left = DIFFICULTIES.flatMap((difficulty) =>
    Array<Difficulty>(needed[difficulty]).fill(difficulty),
  );
  return left[Math.floor(random() * left.length)];
}

function addDays(date: string, days: number): string {
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}
const monday = (date: string) => addDays(date, -((new Date(date).getUTCDay() + 6) % 7));
