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
      imported_at TEXT NOT NULL,
      week_start_date TEXT,
      week_end_date TEXT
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

    CREATE TABLE IF NOT EXISTS pomodoro_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_key TEXT,
      session_type TEXT NOT NULL CHECK(session_type IN ('focus', 'short_break', 'long_break')),
      status TEXT NOT NULL CHECK(status IN ('running', 'paused', 'completed', 'cancelled')),
      duration_seconds INTEGER NOT NULL,
      remaining_seconds INTEGER NOT NULL,
      started_at TEXT,
      ends_at TEXT,
      completed_at TEXT,
      actual_seconds INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(task_key) REFERENCES planned_tasks(task_key) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS pomodoro_state (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      completed_focus_cycles INTEGER NOT NULL DEFAULT 0
    );
    INSERT OR IGNORE INTO pomodoro_state (id, completed_focus_cycles) VALUES (1, 0);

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

  // Upgrade databases created by earlier app versions without losing user data.
  const weeklyPlanColumns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(weekly_plans)");
  const columnNames = new Set(weeklyPlanColumns.map(column => column.name));
  if (!columnNames.has("week_start_date")) {
    await db.execAsync("ALTER TABLE weekly_plans ADD COLUMN week_start_date TEXT;");
  }
  if (!columnNames.has("week_end_date")) {
    await db.execAsync("ALTER TABLE weekly_plans ADD COLUMN week_end_date TEXT;");
  }
}
