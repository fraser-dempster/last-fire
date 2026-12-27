import { readFileSync } from 'node:fs';
import { openDb } from './db.ts';
import { approvePrompt, gameDate, importPrompt } from './prompts.ts';
import { buildServer } from './server.ts';

const db = await openDb();

// On your own computer, make sure there's always something to play.
if (!process.env.DATABASE_URL && process.env.NODE_ENV !== 'production') {
  const date = gameDate();
  const [today] = await db.query('select status from prompts where play_on = $1', [date]);
  if (!today) {
    const example = readFileSync(new URL('../examples/spikes.json', import.meta.url), 'utf8');
    await importPrompt(db, { ...JSON.parse(example), date });
    await approvePrompt(db, date);
    console.log(`Loaded the example prompt for ${date}.`);
  } else if (today.status === 'draft') {
    console.log(`Today's prompt is still a draft. Run: npm run answers approve ${date}`);
  }
}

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
