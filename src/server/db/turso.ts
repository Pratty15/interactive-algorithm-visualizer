// Turso/libSQL helper (optional).
// Configure via TURSO_DATABASE_URL and optionally TURSO_AUTH_TOKEN.
import { createClient } from '@libsql/client';

function getTursoEnv() {
  return {
    url: process.env.TURSO_DATABASE_URL ?? process.env.LIBSQL_DATABASE_URL ?? '',
    authToken: process.env.TURSO_AUTH_TOKEN ?? process.env.LIBSQL_AUTH_TOKEN ?? ''
  };
}

export function getTursoClient(): any | null {
  const { url, authToken } = getTursoEnv();
  if (!url) return null;

  // Keep it loosely typed so this project still builds even if the exact client API differs.
  const client: any = createClient({
    url,
    authToken: authToken || undefined
  });
  return client;
}

export async function recordFibRun(n: number, result: number) {
  const client = getTursoClient();
  if (!client) {
    return { ok: false as const, reason: 'Turso not configured' };
  }

  const id =
    typeof (globalThis as any)?.crypto?.randomUUID === 'function'
      ? (globalThis as any).crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const createdAt = Math.floor(Date.now() / 1000);

  await client.execute?.({
    sql: `CREATE TABLE IF NOT EXISTS fib_runs (
      id TEXT PRIMARY KEY,
      n INTEGER NOT NULL,
      result INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );`,
    args: []
  });

  await client.execute?.({
    sql: `INSERT INTO fib_runs (id, n, result, created_at) VALUES (?, ?, ?, ?);`,
    args: [id, n, result, createdAt]
  });

  return { ok: true as const, id };
}

