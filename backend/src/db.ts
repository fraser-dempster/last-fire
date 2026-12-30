import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

type Row = Record<string, any>;
export interface Queries {
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Runs several statements at once, without parameters. */
  exec(sql: string): Promise<void>;
}
export interface Db extends Queries {
  transaction<T>(work: (tx: Queries) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));

/** Hosted Postgres when DATABASE_URL is set, otherwise a local one that needs no install. */
export async function openDb(): Promise<Db> {
  const db = process.env.DATABASE_URL ? hosted(process.env.DATABASE_URL) : await local();
  await migrate(db);
  return db;
}

export async function memoryDb(): Promise<Db> {
  const db = wrapLocal(new PGlite());
  await migrate(db);
  return db;
}

export function openPool(connectionString: string) {
  // Without a limit, a database that's down leaves every player waiting forever.
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 5000 });
  // Hosted databases close idle connections. The pool opens new ones, but only if we listen here:
  // an error nobody listens for stops the whole backend.
  pool.on('error', (error) => console.error('Lost a database connection:', error.message));
  return pool;
}

function hosted(connectionString: string): Db {
  const pool = openPool(connectionString);
  const wrap = (client: pg.Pool | pg.PoolClient): Queries => ({
    query: async (sql, params) => (await client.query(sql, params)).rows as any,
    exec: async (sql) => void (await client.query(sql)),
  });
  return {
    ...wrap(pool),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const result = await work(wrap(client));
        await client.query('commit');
        return result;
      } catch (error) {
        await client.query('rollback');
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function local(): Promise<Db> {
  const folder = path('../.data');
  mkdirSync(folder, { recursive: true });
  // The local database only allows one program at a time.
  const lock = `${folder}/in-use-by`;
  const other = Number(readIfExists(lock));
  if (other && other !== process.pid && isRunning(other)) {
    throw new Error(
      'The local database is already open. Stop `npm run dev` first, then try again.',
    );
  }
  writeFileSync(lock, String(process.pid));
  return wrapLocal(new PGlite(`${folder}/postgres`));
}

function wrapLocal(lite: PGlite): Db {
  const wrap = (client: Pick<PGlite, 'query' | 'exec'>): Queries => ({
    query: async (sql, params) => (await client.query(sql, params as any[])).rows as any,
    exec: async (sql) => void (await client.exec(sql)),
  });
  return {
    ...wrap(lite),
    transaction: (work) => lite.transaction((tx) => work(wrap(tx as any))) as any,
    close: () => lite.close(),
  };
}

async function migrate(db: Db) {
  await db.exec('create table if not exists migrations (name text primary key)');
  const done = new Set((await db.query('select name from migrations')).map((row) => row.name));
  for (const name of readdirSync(path('../migrations')).sort()) {
    if (done.has(name) || !name.endsWith('.sql')) continue;
    await db.transaction(async (tx) => {
      await tx.exec(readFileSync(path(`../migrations/${name}`), 'utf8'));
      await tx.query('insert into migrations values ($1)', [name]);
    });
  }
}

function readIfExists(file: string) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}
function isRunning(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
