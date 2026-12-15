import Database from 'better-sqlite3';
import path from 'path';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { articles } from '../db/sqlite-schema';

const SQLITE_DB_PATH = process.env.SQLITE_DB_PATH || path.resolve(process.cwd(), 'torn-ring.sqlite');

const sqliteClient = new Database(SQLITE_DB_PATH);

// Enable WAL mode for better concurrent access
sqliteClient.pragma('journal_mode = WAL');

// Create articles table if not exists
sqliteClient.exec(`
  CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    original_url TEXT NOT NULL,
    source TEXT NOT NULL,
    category TEXT NOT NULL,
    excerpt TEXT,
    body TEXT,
    image_url TEXT,
    score INTEGER,
    tags TEXT,
    ai_generated INTEGER NOT NULL DEFAULT 0,
    published_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export const sqliteDb = drizzle(sqliteClient);
export { sqliteClient };
