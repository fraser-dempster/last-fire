import type {
  AnswerResponse,
  Campers,
  FinishResponse,
  StartRunResponse,
  Today,
} from '../../shared/api.ts';
import { burnTime, LOG_GAP, NIGHT_SECONDS, type Log } from '../../shared/rules.ts';
import type { Db, Queries } from './db.ts';
import { findAnswer, toKey } from './match.ts';
import { servedDate } from './prompts.ts';

/** With fewer finished runs than this today, compare with everyone who has ever played. */
export const ENOUGH_CAMPERS = 50;
/** Allowance for a slow connection, in seconds. */
const GRACE = 0.5;

export class NotFound extends Error {}

async function todaysPrompt(db: Queries, now: Date) {
  const [prompt] = await db.query(
    `select id, text, play_on::text as date from prompts where play_on = $1 and status = 'approved'`,
    [servedDate(now)],
  );
  if (!prompt) throw new NotFound('There is no prompt for today yet.');
  return prompt;
}

export async function getToday(db: Db, now = new Date()): Promise<Today> {
  const prompt = await todaysPrompt(db, now);
  return { date: prompt.date, prompt: prompt.text, campers: await getCampers(db, prompt.id) };
}

async function getBasis(db: Queries, promptId: number, except?: string) {
  const [count] = await db.query(
    `select count(*) filter (where prompt_id = $1)::int as today, count(*)::int as total
     from runs where counts and finished_at is not null and id is distinct from $2::uuid`,
    [promptId, except ?? null],
  );
  const basis: Campers['basis'] =
    count.today >= ENOUGH_CAMPERS ? 'today' : count.total ? 'all' : 'none';
  return basis;
}

async function getCampers(db: Queries, promptId: number): Promise<Campers> {
  const basis = await getBasis(db, promptId);
  if (basis === 'none') return { basis, times: [] };
  const [row] = await db.query(
    `select percentile_disc((select array_agg(i / 20.0::float8 order by i) from generate_series(1, 20) i))
       within group (order by seconds) as times
     from runs where counts and finished_at is not null and ($2 or prompt_id = $1)`,
    [promptId, basis === 'all'],
  );
  return { basis, times: row.times };
}

export async function startRun(
  db: Db,
  deviceId: string,
  now = new Date(),
): Promise<StartRunResponse> {
  const prompt = await todaysPrompt(db, now);
  const add = (counts: boolean) =>
    db.query(
      `insert into runs (prompt_id, device_id, counts) values ($1, $2, $3)
       on conflict do nothing returning id`,
      [prompt.id, deviceId, counts],
    );
  // Opening the page isn't a try. Reuse today's counted run until its clock has started.
  const [waiting] = await db.query(
    `select id from runs where prompt_id = $1 and device_id = $2 and counts and started_at is null`,
    [prompt.id, deviceId],
  );
  if (waiting) return { runId: waiting.id, counts: true };
  const [first] = await add(true);
  if (first) return { runId: first.id, counts: true };
  const [replay] = await add(false);
  return { runId: replay.id, counts: false };
}

/** Locks the run, so two answers sent at once are handled one after the other. */
async function lockRun(tx: Queries, runId: string) {
  const [run] = await tx.query('select * from runs where id = $1 for update', [runId]);
  if (!run) throw new NotFound('That run does not exist.');
  const logs = await tx.query<Log & { answer_id: number }>(
    `select g.at, g.answer_id, a.rarity from guesses g join answers a on a.id = g.answer_id
     where g.run_id = $1 and g.result = 'accepted' order by g.at`,
    [runId],
  );
  return { run, logs };
}

const secondsSince = (start: Date | string, now: Date) =>
  Math.max(0, (now.getTime() - new Date(start).getTime()) / 1000);

/** Starts the clock. Asking twice doesn't restart it. */
export async function beginRun(db: Db, runId: string, now = new Date()): Promise<void> {
  const [run] = await db.query(
    'update runs set started_at = coalesce(started_at, $2) where id = $1 returning id',
    [runId, now.toISOString()],
  );
  if (!run) throw new NotFound('That run does not exist.');
}

export function submitAnswer(
  db: Db,
  runId: string,
  text: string,
  now = new Date(),
): Promise<AnswerResponse> {
  return db.transaction(async (tx) => {
    const { run, logs } = await lockRun(tx, runId);
    if (run.finished_at) return { result: 'finished' };
    if (!run.started_at)
      await tx.query('update runs set started_at = $2 where id = $1', [runId, now.toISOString()]);
    let at = run.started_at ? secondsSince(run.started_at, now) : 0;
    const outAt = burnTime(logs);
    // The fire is out, or it will last until sunrise and the night is already won.
    if (at > outAt + GRACE || outAt >= NIGHT_SECONDS) return { result: 'finished' };
    at = Math.min(at, outAt - 0.001);

    const save = (result: string, answerId: number | null) =>
      tx.query(
        'insert into guesses (run_id, text, at, result, answer_id) values ($1, $2, $3, $4, $5)',
        [runId, text, at, result, answerId],
      );
    const rows = await tx.query('select key, answer_id from answer_keys where prompt_id = $1', [
      run.prompt_id,
    ]);
    const answerId = findAnswer(toKey(text), new Map(rows.map((row) => [row.key, row.answer_id])));
    if (answerId === undefined) {
      await save('unknown', null);
      return { result: 'unknown' };
    }
    const [answer] = await tx.query('select name, rarity from answers where id = $1', [answerId]);
    if (logs.some((log) => log.answer_id === answerId)) {
      await save('repeat', answerId);
      return { result: 'repeat', name: answer.name };
    }
    const last = logs.at(-1);
    // The game leaves the whole gap. Half of it here allows for an uneven connection.
    if (last && at - last.at < LOG_GAP / 2) return { result: 'too_fast' };
    await save('accepted', answerId);
    return { result: 'accepted', name: answer.name, rarity: answer.rarity };
  });
}

/** The backend works out the time itself, so a made-up score can't be sent in. */
export async function finishRun(db: Db, runId: string, now = new Date()): Promise<FinishResponse> {
  return db.transaction(async (tx) => {
    const { run, logs } = await lockRun(tx, runId);
    let seconds: number = run.seconds;
    if (!run.finished_at) {
      if (!run.started_at) return { seconds: 0, outlasted: null, basis: 'none' };
      seconds = burnTime(logs);
      // The game skips ahead once the fire will last until sunrise, so a won night counts in full.
      if (seconds < NIGHT_SECONDS) seconds = Math.min(seconds, secondsSince(run.started_at, now));
      await tx.query('update runs set finished_at = $2, seconds = $3 where id = $1', [
        runId,
        now.toISOString(),
        seconds,
      ]);
    }
    const basis = await getBasis(tx, run.prompt_id, runId);
    if (basis === 'none') return { seconds, outlasted: null, basis };
    const [row] = await tx.query(
      `select floor(100.0 * count(*) filter (where seconds < $3) / count(*))::int as outlasted
       from runs where counts and finished_at is not null and id <> $4 and ($2 or prompt_id = $1)`,
      [run.prompt_id, basis === 'all', seconds, runId],
    );
    return { seconds, outlasted: row.outlasted, basis };
  });
}
