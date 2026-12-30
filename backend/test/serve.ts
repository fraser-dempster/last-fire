/** The backend for the browser tests: only the example prompt, all in memory, gone when it stops. */
import { readFileSync } from 'node:fs';
import { memoryDb } from '../src/db.ts';
import { gameDate, importPrompt, schedulePrompt } from '../src/prompts.ts';
import { buildServer } from '../src/server.ts';

const db = await memoryDb();
const example = JSON.parse(
  readFileSync(new URL('../examples/spikes.json', import.meta.url), 'utf8'),
);
const DAY = 24 * 60 * 60 * 1000;
// Tomorrow too, in case the tests run past midnight.
for (const time of [Date.now(), Date.now() + DAY])
  await schedulePrompt(db, await importPrompt(db, example), gameDate(new Date(time)));
await buildServer(db).listen({ port: Number(process.env.PORT), host: '127.0.0.1' });
