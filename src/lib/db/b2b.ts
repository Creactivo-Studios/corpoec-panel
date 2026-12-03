import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";

declare global {
  var __corpoecB2bPool: Pool | undefined;
}

export function getB2bPool(): Pool {
  if (globalThis.__corpoecB2bPool) {
    return globalThis.__corpoecB2bPool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL no está configurada");
  }

  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    statement_timeout: 5000,
  });

  if (process.env.NODE_ENV !== "production") {
    globalThis.__corpoecB2bPool = pool;
  } else {
    globalThis.__corpoecB2bPool = pool;
  }

  return pool;
}

export async function queryB2b<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values?: unknown[]
): Promise<QueryResult<T>> {
  const pool = getB2bPool();
  return pool.query<T>(text, values);
}

export async function withB2bTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getB2bPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
