import assert from 'node:assert/strict';
import { test } from 'vitest';
import { memoryDb } from '../src/db.ts';

test('every table is locked, so a public database API can not read the answers', async () => {
  const db = await memoryDb();
  const unlocked = await db.query(
    `select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity`,
  );
  await db.close();
  assert.deepEqual(unlocked, []);
});
