import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { memoryDb, openPool } from '../src/db.ts';

test('every table is locked, so a public database API can not read the answers', async () => {
  const db = await memoryDb();
  const unlocked = await db.query(
    `select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity`,
  );
  await db.close();
  assert.deepEqual(unlocked, []);
});

test('losing an idle connection does not stop the backend', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  // Making a pool doesn't connect to anything yet.
  const pool = openPool('postgres://127.0.0.1:1/none');
  pool.emit('error', new Error('gone'), undefined as never);
  assert.equal(log.mock.calls.length, 1);
  log.mockRestore();
  await pool.end();
});
