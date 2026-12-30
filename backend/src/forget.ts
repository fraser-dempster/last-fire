import type { Db } from './db.ts';

/** The privacy page promises this, so change it there too. */
export const KEPT_DAYS = 90;

/**
 * Deletes who played and what they typed, once it's old enough. How long each fire lasted stays,
 * because new players are compared with it, but nothing says whose it was.
 */
export function forgetPlayers(db: Db, now = new Date()): Promise<void> {
  const before = new Date(now.getTime() - KEPT_DAYS * 24 * 60 * 60 * 1000).toISOString();
  return db.transaction(async (tx) => {
    await tx.query('delete from runs where created_at < $1 and finished_at is null', [before]);
    await tx.query(
      'delete from guesses using runs where runs.id = guesses.run_id and runs.created_at < $1',
      [before],
    );
    await tx.query(
      `update runs set device_id = 'forgotten-' || id
       where created_at < $1 and device_id not like 'forgotten-%'`,
      [before],
    );
  });
}
