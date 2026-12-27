/** Command line for getting answers ready ahead of time. Run `npm run answers` for help. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { openDb } from './db.ts';
import { approvePrompt, gameDate, importPrompt, reopenPrompt } from './prompts.ts';

const HELP = `npm run answers import <file.json>   Save a day as a draft
npm run answers approve <date>       Let players see it on that day
npm run answers reopen <date>        Turn a future day back into a draft
npm run answers status               Show the next 14 days
npm run answers misses <date>        Words players tried that weren't on the list`;

const [command, value] = process.argv.slice(2);
const needsValue = ['import', 'approve', 'reopen', 'misses'];
if (!(command === 'status' || (needsValue.includes(command) && value))) {
  console.log(HELP);
  process.exit(command ? 1 : 0);
}

try {
  const db = await openDb();
  if (command === 'import') {
    // npm runs this from backend/, so resolve paths from where the person typed the command.
    const file = JSON.parse(readFileSync(resolve(process.env.INIT_CWD ?? '.', value), 'utf8'));
    await importPrompt(db, file);
    console.log(`Saved ${file.answers.length} answers for ${file.date} as a draft.`);
  } else if (command === 'approve') {
    await approvePrompt(db, value);
    console.log(`${value} is approved.`);
  } else if (command === 'reopen') {
    await reopenPrompt(db, value);
    console.log(`${value} is a draft again.`);
  } else if (command === 'misses') {
    const rows = await db.query(
      `select lower(g.text) as text, count(*)::int as times from guesses g
       join runs r on r.id = g.run_id join prompts p on p.id = r.prompt_id
       where p.play_on = $1 and g.result = 'unknown'
       group by 1 order by 2 desc, 1 limit 100`,
      [value],
    );
    console.log(rows.map((row) => `${row.times}  ${row.text}`).join('\n') || 'None.');
  } else {
    const rows = await db.query(
      `select d::date::text as date, p.text, p.status,
         (select count(*)::int from answers a where a.prompt_id = p.id) as answers
       from generate_series($1::date, $1::date + 13, '1 day') d
       left join prompts p on p.play_on = d::date order by d`,
      [gameDate()],
    );
    for (const row of rows)
      console.log(
        `${row.date}  ${row.status ? `${row.status}, ${row.answers} answers: ${row.text}` : 'MISSING'}`,
      );
  }
  await db.close();
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
