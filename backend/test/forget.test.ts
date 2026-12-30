import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { memoryDb } from '../src/db.ts';
import { forgetPlayers, KEPT_DAYS } from '../src/forget.ts';
import { beginRun, finishRun, startRun, submitAnswer } from '../src/game.ts';
import { gameDate, importPrompt, schedulePrompt } from '../src/prompts.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('old games are kept without who played or what they typed', async () => {
  const db = await memoryDb();
  await schedulePrompt(
    db,
    await importPrompt(db, JSON.parse(read('../examples/spikes.json'))),
    gameDate(),
  );
  const { runId } = await startRun(db, 'player');
  await beginRun(db, runId);
  await submitAnswer(db, runId, 'cactus');
  await submitAnswer(db, runId, 'my secret');
  await finishRun(db, runId);
  await startRun(db, 'only looked');

  const after = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const everything = async () => ({
    runs: await db.query('select device_id from runs order by created_at'),
    guesses: (await db.query('select id from guesses')).length,
  });
  await forgetPlayers(db, after(KEPT_DAYS - 1));
  assert.deepEqual(await everything(), {
    runs: [{ device_id: 'player' }, { device_id: 'only looked' }],
    guesses: 2,
  });

  // Twice, because it runs every day.
  await forgetPlayers(db, after(KEPT_DAYS + 1));
  await forgetPlayers(db, after(KEPT_DAYS + 2));
  assert.deepEqual(await everything(), {
    runs: [{ device_id: `forgotten-${runId}` }],
    guesses: 0,
  });
  const [run] = await db.query('select seconds from runs');
  assert.equal(typeof run.seconds, 'number');
  await db.close();
});

test('the privacy page says how long it really is', () => {
  assert.match(read('../../frontend/privacy.html'), new RegExp(`After <em>${KEPT_DAYS} days</em>`));
});
