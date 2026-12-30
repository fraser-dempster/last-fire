import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, test } from 'vitest';
import type { PromptFile } from '../../shared/api.ts';
import { NIGHT_SECONDS } from '../../shared/rules.ts';
import { memoryDb, type Db } from '../src/db.ts';
import {
  beginRun,
  ENOUGH_CAMPERS,
  finishRun,
  getToday,
  startRun,
  submitAnswer,
} from '../src/game.ts';
import { toKey } from '../src/match.ts';
import {
  checkFile,
  gameDate,
  importPrompt,
  schedulePrompt,
  unschedulePrompt,
} from '../src/prompts.ts';
import { buildServer } from '../src/server.ts';

const example: PromptFile = JSON.parse(
  readFileSync(new URL('../examples/spikes.json', import.meta.url), 'utf8'),
);
const DAY = '2026-12-28';
const at = (seconds: number) => new Date(Date.parse(`${DAY}T12:00:00Z`) + seconds * 1000);
let db: Db;

beforeAll(async () => {
  process.env.GAME_TIME_ZONE = 'UTC';
  db = await memoryDb();
});
afterAll(() => db.close());
beforeEach(async () => {
  await db.exec('truncate prompts, answers, answer_keys, runs, guesses cascade');
  await schedulePrompt(db, await importPrompt(db, example), DAY, DAY);
});

async function play(device: string, answers: [number, string][], end = 400) {
  const { runId, played } = await startRun(db, device, at(0));
  const results = [];
  for (const [time, text] of answers) results.push(await submitAnswer(db, runId, text, at(time)));
  return { runId, played, results, finish: await finishRun(db, runId, at(end)) };
}

test('spelling variations count as the same answer', () => {
  for (const text of ['Sea Urchins', 'the sea-urchin', ' SEA  URCHIN '])
    assert.equal(toKey(text), toKey('sea urchin'));
  assert.equal(toKey('cactus'), 'cactus');
  assert.equal(toKey('Brushes'), toKey('brush'));
});

test('a typo never counts, but gets a suggestion that does', async () => {
  const { results } = await play('a', [
    [0, 'hegdehog'],
    [1, 'Drawing Pinn'],
    [2, 'drawing pin'],
    [3, 'drawing pinn'],
    [4, 'xylophone'],
  ]);
  assert.deepEqual(results, [
    { result: 'unknown', suggestion: 'hedgehog' },
    { result: 'unknown', suggestion: 'drawing pin' },
    { result: 'accepted', name: 'pin', rarity: 'common' },
    // It's on the fire already, so there's no use suggesting it.
    { result: 'unknown', suggestion: undefined },
    { result: 'unknown', suggestion: undefined },
  ]);
});

test('a full run', async () => {
  const { results, finish, played } = await play('a', [
    [0, 'cactus'],
    [2, 'Sea Urchins'],
    [4, 'cacti?'],
    [5, 'the cactus'],
    [6, 'zzzzzzzz'],
    [60, 'hedgehog'],
  ]);
  assert.equal(played, false);
  assert.deepEqual(
    results.map((r) => r.result),
    ['accepted', 'accepted', 'unknown', 'repeat', 'unknown', 'finished'],
  );
  assert.deepEqual(results[1], { result: 'accepted', name: 'sea urchin', rarity: 'uncommon' });
  // 20 to start with, plus 3 for the cactus and 5 for the urchin.
  assert.ok(Math.abs(finish.seconds - 28) < 0.01);
  assert.deepEqual([finish.outlasted, finish.basis], [null, 'none']);
  assert.deepEqual(finish.rarities, ['common', 'uncommon']);
  assert.equal(finish.score.total, 90);
});

/** Counts how often the whole answer list is fetched. */
function countLoads(real: Db) {
  const counter = { loads: 0 };
  const transaction: Db['transaction'] = (work) =>
    real.transaction((tx) =>
      work({
        ...tx,
        query: (sql, params) => {
          if (sql.includes('from answer_keys')) counter.loads++;
          return tx.query(sql, params);
        },
      }),
    );
  return { counter, counted: { ...real, transaction } };
}

test('the answer list is loaded once, not for every guess', async () => {
  const { counter, counted } = countLoads(db);
  for (const device of ['a', 'b']) {
    const { runId } = await startRun(db, device, at(0));
    const results = [];
    for (const [i, text] of ['cactus', 'zzzzzzzz', 'cactus'].entries())
      results.push((await submitAnswer(counted, runId, text, at(i))).result);
    assert.deepEqual(results, ['accepted', 'unknown', 'repeat']);
  }
  const { runId } = await startRun(db, 'c', at(0));
  assert.deepEqual(await submitAnswer(counted, runId, 'hegdehog', at(0)), {
    result: 'unknown',
    suggestion: 'hedgehog',
  });
  assert.equal(counter.loads, 1);
});

test('a night that runs past the day change keeps its own list', async () => {
  const { counter, counted } = countLoads(db);
  const next: PromptFile = { ...example, answers: [{ name: 'butter', rarity: 'common' }] };
  await schedulePrompt(db, await importPrompt(db, { ...next, prompt: 'Next' }), '2026-12-29', DAY);
  const midnight = Date.parse('2026-12-29T00:00:00Z');
  const before = new Date(midnight - 1000);
  const after = new Date(midnight + 1000);
  const late = await startRun(db, 'late', before);
  await submitAnswer(counted, late.runId, 'cactus', before);
  const early = await startRun(db, 'early', after);
  const guess = async (runId: string, text: string) =>
    (await submitAnswer(counted, runId, text, after)).result;
  assert.equal(await guess(early.runId, 'nail'), 'unknown');
  assert.equal(await guess(early.runId, 'butter'), 'accepted');
  assert.equal(await guess(late.runId, 'butter'), 'unknown');
  assert.equal(await guess(late.runId, 'nail'), 'accepted');
  assert.equal(counter.loads, 2);
});

test('only the last two lists stay in memory', async () => {
  const { counter, counted } = countLoads(db);
  const days = [DAY, '2026-12-29', '2026-12-30'];
  const runs = [];
  for (const [i, day] of days.entries()) {
    if (i) await schedulePrompt(db, await importPrompt(db, { ...example, prompt: day }), day, DAY);
    runs.push((await startRun(db, 'a', at(i * 86400))).runId);
    await submitAnswer(counted, runs[i], 'cactus', at(i * 86400));
  }
  assert.equal(counter.loads, 3);
  await submitAnswer(counted, runs[1], 'nail', at(86401));
  assert.equal(counter.loads, 3);
  await submitAnswer(counted, runs[0], 'nail', at(1));
  assert.equal(counter.loads, 4);
});

test('logs can not be thrown on faster than the rules allow', async () => {
  const { results } = await play('a', [
    [0, 'cactus'],
    [0.1, 'nail'],
    [0.3, 'nail'],
    [0.6, 'mace'],
  ]);
  assert.deepEqual(
    results.map((r) => r.result),
    ['accepted', 'too_fast', 'accepted', 'accepted'],
  );
});

test('everyone gets one night a day, and coming back shows how it went', async () => {
  const first = await play('a', [[0, 'cactus']]);
  assert.deepEqual(await finishRun(db, first.runId, at(999)), first.finish);
  const again = await play('a', [[0, 'mace']]);
  assert.equal(again.played, true);
  assert.equal(again.runId, first.runId);
  assert.deepEqual(again.results, [{ result: 'finished' }]);
  assert.deepEqual(again.finish, first.finish);
  assert.equal((await db.query('select 1 from runs')).length, 1);
  // Someone else on the same day, and the same player the next day, start fresh.
  assert.equal((await startRun(db, 'b', at(0))).played, false);
  await schedulePrompt(db, await importPrompt(db, example), '2026-12-29', DAY);
  assert.equal((await startRun(db, 'a', at(86400))).played, false);
});

test('leaving halfway uses up the night', async () => {
  const { runId } = await startRun(db, 'a', at(0));
  await beginRun(db, runId, at(0));
  await submitAnswer(db, runId, 'cactus', at(2));
  assert.deepEqual(await startRun(db, 'a', at(10)), { runId, played: true });
  const finish = await finishRun(db, runId, at(10));
  assert.deepEqual([finish.seconds, finish.rarities], [10, ['common']]);
});

test('the clock starts once, even without an answer', async () => {
  const { runId } = await startRun(db, 'a', at(0));
  await beginRun(db, runId, at(10));
  await beginRun(db, runId, at(20));
  assert.equal((await finishRun(db, runId, at(400))).seconds, 20);
  assert.equal((await startRun(db, 'a', at(401))).played, true);
  await assert.rejects(beginRun(db, '00000000-0000-0000-0000-000000000000'), /does not exist/);
});

test('lasting the whole night stops the clock at sunrise', async () => {
  const best = example.answers
    .filter(({ rarity }) => rarity === 'rare' || rarity === 'legendary')
    .map(({ name }, i): [number, string] => [i * 9, name]);
  const { results, finish } = await play('a', [...best, [71, 'cactus']]);
  assert.equal(finish.seconds, NIGHT_SECONDS);
  assert.equal(results.at(-1)!.result, 'finished');
});

test('a night counts in full as soon as the fire will last until sunrise', async () => {
  const best = example.answers
    .filter(({ rarity }) => rarity === 'rare' || rarity === 'legendary')
    .map(({ name }, i): [number, string] => [i * 2, name]);
  const { results, finish } = await play('a', best, 40);
  assert.equal(finish.seconds, NIGHT_SECONDS);
  assert.equal(results.at(-1)!.result, 'finished');
  // Stopping early without enough fuel only counts the time that passed.
  assert.equal((await play('b', [[0, 'cactus']], 5)).finish.seconds, 5);
});

test('opening the page twice does not use up your try', async () => {
  const one = await startRun(db, 'a', at(0));
  assert.deepEqual(await startRun(db, 'a', at(5)), one);
});

test('the percentage comes from real runs, today only once enough people have played', async () => {
  for (let i = 0; i < 4; i++) await play(`short${i}`, [[0, 'zzzzzzzz']]);
  const early = await play('me', [[0, 'cactus']]);
  assert.deepEqual([early.finish.outlasted, early.finish.basis], [100, 'all']);
  const slow = await play('other', [[0, 'zzzzzzzz']]);
  assert.equal(slow.finish.outlasted, 0);
  for (let i = 0; i < ENOUGH_CAMPERS; i++) await play(`more${i}`, [[0, 'zzzzzzzz']]);
  const { campers } = await getToday(db, at(0));
  assert.equal(campers.basis, 'today');
  assert.equal(campers.times.length, 20);
});

test('a prompt is hidden until it is given a day, and can be taken off it again', async () => {
  const tomorrow = new Date('2026-12-29T12:00:00Z');
  const id = await importPrompt(db, { ...example, prompt: 'Next' });
  await assert.rejects(getToday(db, tomorrow), /no prompt/);
  await schedulePrompt(db, id, '2026-12-29', DAY);
  assert.equal((await getToday(db, tomorrow)).prompt, 'Next');
  await unschedulePrompt(db, id, DAY);
  await assert.rejects(getToday(db, tomorrow), /no prompt/);
});

test('a prompt can not change once its day starts, or take a day that is gone or full', async () => {
  const [{ id: started }] = await db.query('select id from prompts');
  await assert.rejects(unschedulePrompt(db, started, DAY), /started on/);
  await assert.rejects(schedulePrompt(db, started, '2026-12-30', DAY), /started on/);
  const id = await importPrompt(db, { ...example, prompt: 'Next' });
  await assert.rejects(schedulePrompt(db, id, DAY, DAY), /already has prompt/);
  await assert.rejects(schedulePrompt(db, id, '2026-12-27', DAY), /already passed/);
  await assert.rejects(schedulePrompt(db, id, 'soon', DAY), /must look like/);
});

test('importing again replaces the unscheduled copy and leaves scheduled ones alone', async () => {
  await importPrompt(db, example);
  await importPrompt(db, example);
  const rows = await db.query('select play_on::text as date from prompts order by play_on');
  assert.deepEqual(
    rows.map((row) => row.date),
    [DAY, null],
  );
});

test('players can not ask for another day', async () => {
  const today = gameDate();
  const later = gameDate(new Date(Date.now() + 5 * 86_400_000));
  await db.exec('truncate prompts cascade');
  const id = await importPrompt(db, { ...example, prompt: 'Today' });
  await schedulePrompt(db, id, today);
  await schedulePrompt(db, await importPrompt(db, { ...example, prompt: 'Later' }), later);
  const app = buildServer(db);
  for (const url of [`/api/today?date=${later}`, `/api/today?play_on=${later}`])
    assert.equal((await app.inject(url)).json().prompt, 'Today');
  assert.equal((await app.inject(`/api/today/${later}`)).statusCode, 404);
  const payload = { deviceId: 'a', date: later, promptId: id + 1 };
  await app.inject({ method: 'POST', url: `/api/runs?date=${later}`, payload });
  assert.deepEqual(await db.query('select prompt_id from runs'), [{ prompt_id: id }]);
  await app.close();
});

test('a file with clashing answers is refused with a reason', () => {
  const { problems } = checkFile({
    prompt: 'x',
    answers: [
      { name: 'urchin', rarity: 'rare' },
      { name: 'sea urchin', aliases: ['urchins'], rarity: 'rare' },
    ],
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /belongs to both/);
});

test('the API never sends the answers, and rejects bad requests', async () => {
  const today = gameDate();
  if (today !== DAY) await schedulePrompt(db, await importPrompt(db, example), today);
  const app = buildServer(db);
  const response = await app.inject('/api/today');
  assert.deepEqual(Object.keys(response.json()).sort(), ['campers', 'date', 'prompt']);
  const send = (url: string, payload: object) => app.inject({ method: 'POST', url, payload });
  assert.equal((await send('/api/runs', {})).statusCode, 400);
  assert.equal((await send('/api/runs/nope/answers', { text: 'x' })).statusCode, 400);
  const { runId } = (await send('/api/runs', { deviceId: 'a' })).json();
  assert.equal(
    (await app.inject({ method: 'POST', url: `/api/runs/${runId}/start` })).statusCode,
    204,
  );
  assert.equal(
    (await send(`/api/runs/${runId}/answers`, { text: 'nail' })).json().rarity,
    'common',
  );
  await app.close();
});
