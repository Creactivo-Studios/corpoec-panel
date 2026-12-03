import { Pool, type QueryResult, type QueryResultRow } from "pg";

declare global {
  var __corpoecChatwootPool: Pool | undefined;
}

export function getChatwootPool(): Pool | null {
  const connectionString = process.env.CHATWOOT_DATABASE_URL?.trim();
  if (!connectionString) {
    return null;
  }

  if (globalThis.__corpoecChatwootPool) {
    return globalThis.__corpoecChatwootPool;
  }

  const pool = new Pool({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 30000,
    statement_timeout: 4000,
    options: "-c default_transaction_read_only=on",
  });

  globalThis.__corpoecChatwootPool = pool;
  return pool;
}

export async function queryChatwoot<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values?: unknown[]
): Promise<QueryResult<T> | null> {
  const pool = getChatwootPool();
  if (!pool) return null;

  try {
    return await pool.query<T>(text, values);
  } catch (error) {
    console.error("[chatwoot-ro] Error consultando chatwoot_postgres:", error);
    return null;
  }
}
