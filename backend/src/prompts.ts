import type { PromptFile } from '../../shared/api.ts';
import { RARITIES } from '../../shared/rules.ts';
import type { Db, Queries } from './db.ts';
import { toKey } from './match.ts';

/** Today's date where the game's day changes. */
export function gameDate(now = new Date()): string {
  const timeZone = process.env.GAME_TIME_ZONE || 'UTC';
  return new Intl.DateTimeFormat('en-CA', { timeZone, dateStyle: 'short' }).format(now);
}

/** The day whose prompt is served. PROMPT_DATE picks another one for testing, never in production. */
export function servedDate(now = new Date()): string {
  const chosen = process.env.NODE_ENV === 'production' ? undefined : process.env.PROMPT_DATE;
  return chosen || gameDate(now);
}

const isDate = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text));

/** A prompt has no day until it's scheduled, so any date in the file is ignored. */
type UndatedPrompt = Omit<PromptFile, 'date'>;

/** Checks a file and explains every problem at once, so it can be fixed in one go. */
export function checkFile(file: UndatedPrompt) {
  const problems: string[] = [];
  const keys = new Map<string, string>();
  if (!file.prompt?.trim()) problems.push('"prompt" is missing.');
  if (!Array.isArray(file.answers) || !file.answers.length) problems.push('"answers" is empty.');
  for (const answer of Array.isArray(file.answers) ? file.answers : []) {
    if (!answer.name?.trim()) {
      problems.push('An answer has no name.');
      continue;
    }
    if (!RARITIES.includes(answer.rarity))
      problems.push(`"${answer.name}" needs a rarity: ${RARITIES.join(', ')}.`);
    for (const spelling of [answer.name, ...(answer.aliases ?? [])]) {
      const key = toKey(spelling);
      const other = keys.get(key);
      if (!key) problems.push(`"${spelling}" has no letters or numbers in it.`);
      else if (other && other !== answer.name)
        problems.push(`"${spelling}" belongs to both "${other}" and "${answer.name}".`);
      keys.set(key, answer.name);
    }
  }
  return { problems, keys };
}

/** Other names that could mean several answers, like "brush" for a hairbrush beside a scrubbing brush. */
export function vagueNames(file: UndatedPrompt): string[] {
  const warnings: string[] = [];
  for (const answer of file.answers)
    for (const alias of answer.aliases ?? []) {
      const others = file.answers.filter(
        (other) => other !== answer && spellings(other).some((text) => endsWith(text, alias)),
      );
      if (others.length)
        warnings.push(
          `"${alias}" counts as "${answer.name}", but could also mean: ${others.map(({ name }) => name).join(', ')}.`,
        );
    }
  return warnings;
}

const spellings = (answer: PromptFile['answers'][number]) => [
  answer.name,
  ...(answer.aliases ?? []),
];

/** Compares whole words, so "paint pot" ends with "pot" but "depot" doesn't. */
function endsWith(text: string, ending: string): boolean {
  const words = (value: string) => value.trim().split(/[\s-]+/);
  return toKey(words(text).slice(-words(ending).length).join(' ')) === toKey(ending);
}

/** Saves a prompt without a day, replacing an unscheduled one with the same text. */
export async function importPrompt(db: Db, file: UndatedPrompt): Promise<number> {
  const { problems, keys } = checkFile(file);
  if (problems.length) throw new Error(problems.join('\n'));
  return db.transaction(async (tx) => {
    const text = file.prompt.trim();
    await tx.query('delete from prompts where text = $1 and play_on is null', [text]);
    const [prompt] = await tx.query('insert into prompts (text) values ($1) returning id', [text]);
    const ids = new Map<string, number>();
    for (const answer of file.answers) {
      if (ids.has(answer.name)) continue;
      const [row] = await tx.query(
        'insert into answers (prompt_id, name, rarity, familiarity) values ($1, $2, $3, $4) returning id',
        [prompt.id, answer.name.trim(), answer.rarity, answer.familiarity ?? null],
      );
      ids.set(answer.name, row.id);
    }
    for (const [key, name] of keys)
      await tx.query('insert into answer_keys values ($1, $2, $3)', [
        prompt.id,
        key,
        ids.get(name),
      ]);
    return prompt.id;
  });
}

interface SavedPrompt {
  id: number;
  text: string;
  /** Null until it's scheduled. */
  date: string | null;
  /** How many common answers it has, which decides its difficulty. */
  common: number;
}

/** Every prompt ever saved, in the order they're played, so a new idea can be compared with them all. */
export const allPrompts = (db: Queries): Promise<SavedPrompt[]> =>
  db.query(`select id, text, play_on::text as date,
      (select count(*)::int from answers a where a.prompt_id = p.id and a.rarity = 'common') as common
    from prompts p order by play_on nulls last, id`);

/** The scheduled prompt with the same words, if there is one. Similar ideas need a person or Claude. */
export async function findRepeat(db: Queries, text: string): Promise<SavedPrompt | undefined> {
  const key = toKey(text);
  return (await allPrompts(db)).find((prompt) => prompt.date && toKey(prompt.text) === key);
}

/** Players see the prompt on this day. A prompt can move until its day starts. */
export async function schedulePrompt(db: Db, id: number, date: string, today = gameDate()) {
  if (!isDate(date)) throw new Error('The date must look like 2026-12-31.');
  if (date < today) throw new Error(`${date} has already passed.`);
  await db.transaction(async (tx) => {
    await checkNotStarted(tx, id, today);
    const [taken] = await tx.query('select id from prompts where play_on = $1 and id <> $2', [
      date,
      id,
    ]);
    if (taken)
      throw new Error(`${date} already has prompt ${taken.id}. Unschedule that one first.`);
    await tx.query('update prompts set play_on = $2 where id = $1', [id, date]);
  });
}

export async function unschedulePrompt(db: Db, id: number, today = gameDate()) {
  await db.transaction(async (tx) => {
    await checkNotStarted(tx, id, today);
    await tx.query('update prompts set play_on = null where id = $1', [id]);
  });
}

async function checkNotStarted(tx: Queries, id: number, today: string) {
  if (!Number.isInteger(id))
    throw new Error('Use the prompt\'s number. "npm run answers status" shows them.');
  const [prompt] = await tx.query(
    'select play_on::text as date from prompts where id = $1 for update',
    [id],
  );
  if (!prompt) throw new Error(`There is no prompt ${id}.`);
  if (prompt.date && prompt.date <= today)
    throw new Error(`Prompt ${id} started on ${prompt.date}, so it can't change.`);
}
