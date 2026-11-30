import { Pool, type PoolClient } from "pg";
import type { Sql } from "@/db/sql";

let pool: Pool | undefined;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      connectionTimeoutMillis: 8000,
      ssl: process.env.DATABASE_SSL === "relax" ? { rejectUnauthorized: false } : undefined,
    });
    pool.on("connect", (client) => {
      void client.query("set statement_timeout = 8000");
    });
  }
  return pool;
}

function wrap(client: Pool | PoolClient): Sql {
  return {
    async query<T extends Record<string, unknown>>(text: string, params: unknown[] = []) {
      const result = await client.query(text, params);
      return result.rows as T[];
    },
    async exec(text: string) {
      await client.query(text);
    },
    async transaction<T>(fn: (sql: Sql) => Promise<T>) {
      const held = await getPool().connect();
      try {
        await held.query("begin");
        const result = await fn(wrap(held));
        await held.query("commit");
        return result;
      } catch (error) {
        await held.query("rollback");
        throw error;
      } finally {
        held.release();
      }
    },
  };
}

export function pgSql(): Sql {
  return wrap(getPool());
}

export function pgliteSql(db: {
  query: (text: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
  exec: (text: string) => Promise<unknown>;
}): Sql {
  const sql: Sql = {
    async query<T extends Record<string, unknown>>(text: string, params: unknown[] = []) {
      const result = await db.query(text, params);
      return result.rows as T[];
    },
    async exec(text: string) {
      await db.exec(text);
    },
    async transaction<T>(fn: (inner: Sql) => Promise<T>) {
      await db.exec("BEGIN");
      try {
        const result = await fn(sql);
        await db.exec("COMMIT");
        return result;
      } catch (error) {
        await db.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return sql;
}
