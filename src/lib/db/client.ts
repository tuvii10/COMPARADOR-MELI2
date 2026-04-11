import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

declare global {
  var _sqliteDb: Database.Database | undefined;
}

export function getDb(): Database.Database {
  if (!global._sqliteDb) {
    const dbPath = process.env.DB_PATH ?? path.join(process.cwd(), "data", "meli_comparador.db");
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
    global._sqliteDb = new Database(dbPath);
    global._sqliteDb.pragma("journal_mode = WAL");
    global._sqliteDb.pragma("foreign_keys = ON");
  }
  return global._sqliteDb;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Params = any[];

export async function query<T>(sql: string, values?: Params): Promise<T[]> {
  const rows = getDb().prepare(sql).all(...(values ?? []));
  return rows as T[];
}

export async function queryOne<T>(sql: string, values?: Params): Promise<T | null> {
  const row = getDb().prepare(sql).get(...(values ?? []));
  return (row ?? null) as T | null;
}

export async function execute(sql: string, values?: Params): Promise<{ insertId: number; affectedRows: number }> {
  const result = getDb().prepare(sql).run(...(values ?? []));
  return { insertId: Number(result.lastInsertRowid), affectedRows: result.changes };
}
