/** Command line for getting answers ready ahead of time. Run `npm run answers` for help. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { openDb, type Db } from './db.ts';
import { printable } from './match.ts';
import { gameDate, importPrompt, schedulePrompt, unschedulePrompt, vagueNames } from './prompts.ts';

const HELP = `npm run answers import <file.json>        Save a prompt, without a day
npm run answers schedule <prompt> <date>  Let players see it on that day
npm run answers unschedule <prompt>       Take it off its day
npm run answers status                    Show the next 14 days, and prompts without a day
npm run answers misses <date>             Words players tried that weren't on the list`;

const [command, value, date] = process.argv.slice(2);
const needsValue = ['import', 'schedule', 'unschedule', 'misses'];
const complete = value && (command !== 'schedule' || date);
if (!(command === 'status' || (needsValue.includes(command) && complete))) {
  console.log(HELP);
  process.exit(command ? 1 : 0);
}

let db: Db | undefined;
try {
  db = await openDb();
  if (command === 'import') {
    // npm runs this from backend/, so resolve paths from where the person typed the command.
    const file = JSON.parse(readFileSync(resolve(process.env.INIT_CWD ?? '.', value), 'utf8'));
    const id = await importPrompt(db, file);
    console.log(`Saved prompt ${id} with ${file.answers.length} answers. It has no day yet.`);
    for (const warning of vagueNames(file)) console.log(`Check: ${warning}`);
    console.log(`Once it's checked, run: npm run answers schedule ${id} <date>`);
  } else if (command === 'schedule') {
    await schedulePrompt(db, Number(value), date);
    console.log(`Prompt ${value} will be played on ${date}.`);
  } else if (command === 'unschedule') {
    await unschedulePrompt(db, Number(value));
    console.log(`Prompt ${value} has no day now.`);
  } else if (command === 'misses') {
    const rows = await db.query(
      `select lower(g.text) as text, count(*)::int as times from guesses g
       join runs r on r.id = g.run_id join prompts p on p.id = r.prompt_id
       where p.play_on = $1 and g.result = 'unknown'
       group by 1 order by 2 desc, 1 limit 100`,
      [value],
    );
    console.log(rows.map((row) => `${row.times}  ${printable(row.text)}`).join('\n') || 'None.');
  } else {
    const rows = await db.query(
      `select d::date::text as date, p.id, p.text,
         (select count(*)::int from answers a where a.prompt_id = p.id) as answers
       from generate_series($1::date, $1::date + 13, '1 day') d
       full join prompts p on p.play_on = d::date
       where d is not null or p.play_on is null order by d, p.id`,
      [gameDate()],
    );
    for (const row of rows)
      console.log(
        `${row.date ?? 'No day yet'}  ${row.id ? `prompt ${row.id}, ${row.answers} answers: ${row.text}` : 'MISSING'}`,
      );
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  // Left open, the local database can keep a failed command from ever ending.
  await db?.close();
}
