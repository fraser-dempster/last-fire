import type { PromptFile } from '../../shared/api.ts';
import { RARITIES } from '../../shared/rules.ts';
import type { Db } from './db.ts';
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

/** Checks a file and explains every problem at once, so it can be fixed in one go. */
export function checkFile(file: PromptFile) {
  const problems: string[] = [];
  const keys = new Map<string, string>();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(file.date ?? '') || Number.isNaN(Date.parse(file.date)))
    problems.push('"date" must look like 2026-12-31.');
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

/** Saves a day as a draft, replacing an earlier draft. Approved days are left alone. */
export async function importPrompt(db: Db, file: PromptFile) {
  const { problems, keys } = checkFile(file);
  if (problems.length) throw new Error(problems.join('\n'));
  await db.transaction(async (tx) => {
    const [existing] = await tx.query('select status from prompts where play_on = $1', [file.date]);
    if (existing?.status === 'approved')
      throw new Error(`${file.date} is already approved. Run "reopen ${file.date}" to change it.`);
    await tx.query('delete from prompts where play_on = $1', [file.date]);
    const [prompt] = await tx.query(
      'insert into prompts (play_on, text) values ($1, $2) returning id',
      [file.date, file.prompt.trim()],
    );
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
  });
}

export async function approvePrompt(db: Db, date: string) {
  const rows = await db.query(
    `update prompts set status = 'approved' where play_on = $1 returning id`,
    [date],
  );
  if (!rows.length) throw new Error(`There is no prompt for ${date}.`);
}

/** Back to draft, so it can be imported again. Not allowed once people can play it. */
export async function reopenPrompt(db: Db, date: string, today = gameDate()) {
  if (date <= today) throw new Error(`${date} has started, so its answers can't change.`);
  await db.query(`update prompts set status = 'draft' where play_on = $1`, [date]);
}
