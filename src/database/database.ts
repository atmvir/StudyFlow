import * as SQLite from "expo-sqlite";

const DATABASE_NAME = "studyflow.db";

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DATABASE_NAME);
  }
  return databasePromise;
}

export async function initializeDatabase(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS weekly_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_id TEXT NOT NULL UNIQUE,
      week_title TEXT NOT NULL,
      schema_version INTEGER NOT NULL,
      imported_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS planned_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_id TEXT NOT NULL,
      day_id TEXT NOT NULL,
      UNIQUE(week_id, day_id),
      FOREIGN KEY(week_id) REFERENCES weekly_plans(week_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS planned_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_key TEXT NOT NULL UNIQUE,
      week_id TEXT NOT NULL,
      day_id TEXT NOT NULL,
      part INTEGER NOT NULL,
      subject TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      description TEXT NOT NULL,
      targets_json TEXT,
      question_count INTEGER,
      completed INTEGER NOT NULL DEFAULT 0,
      actual_minutes INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY(week_id, day_id) REFERENCES planned_days(week_id, day_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS catch_up_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_task_key TEXT NOT NULL UNIQUE,
      week_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0
    );
  `);
}
