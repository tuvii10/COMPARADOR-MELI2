import { getDb } from "./client";

let initialized = false;

export function initDb(): void {
  if (initialized) return;

  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT    PRIMARY KEY,
      email         TEXT    UNIQUE NOT NULL,
      name          TEXT    NOT NULL,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL DEFAULT 'operator',
      active        INTEGER NOT NULL DEFAULT 1,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS user_products (
      id             TEXT    PRIMARY KEY,
      user_id        TEXT    NOT NULL,
      url            TEXT    NOT NULL,
      internal_costs TEXT,
      position       INTEGER NOT NULL DEFAULT 0,
      created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE (user_id, url)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS watched_sellers (
      id       TEXT    PRIMARY KEY,
      user_id  TEXT    NOT NULL,
      nickname TEXT    NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE (user_id, nickname)
    )
  `);

  initialized = true;
  console.log("[db] Tablas SQLite inicializadas correctamente");
}
