import { readFileSync } from 'node:fs';
import { openDb } from './db.ts';
import { forgetPlayers } from './forget.ts';
import { gameDate, importPrompt, schedulePrompt } from './prompts.ts';
import { buildServer } from './server.ts';

const db = await openDb();

// On your own computer, make sure there's always something to play.
if (!process.env.DATABASE_URL && process.env.NODE_ENV !== 'production') {
  const date = gameDate();
  const [today] = await db.query('select id from prompts where play_on = $1', [date]);
  if (!today) {
    const example = readFileSync(new URL('../examples/spikes.json', import.meta.url), 'utf8');
    await schedulePrompt(db, await importPrompt(db, JSON.parse(example)), date);
    console.log(`Loaded the example prompt for ${date}.`);
  }
}

// Every day, and at the start in case it's never up for a whole one.
const DAY = 24 * 60 * 60 * 1000;
const forget = () =>
  forgetPlayers(db).catch((error) => console.error('Could not delete old games:', error.message));
void forget();
setInterval(forget, DAY).unref();

const app = buildServer(db, { logger: process.env.NODE_ENV === 'production' });
const address = await app.listen({
  port: Number(process.env.PORT) || 3001,
  host: process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1',
});
console.log(`Backend ready at ${address}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, async () => {
    await app.close();
    await db.close();
    process.exit(0);
  });
