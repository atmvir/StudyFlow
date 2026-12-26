import { getDatabase } from "../database/database";
import { getActiveWeeklyPlan } from "./weekly-plan-repository";
import { getRemainingPomodoroSeconds, validatePomodoroDuration } from "./pomodoro-time";

export type PomodoroType = "focus" | "short_break" | "long_break";
export type PomodoroStatus = "running" | "paused" | "completed" | "cancelled";

export interface PomodoroSession {
  id: number;
  taskKey: string | null;
  sessionType: PomodoroType;
  status: PomodoroStatus;
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: string | null;
  endsAt: string | null;
  actualSeconds: number;
}

const mapSession = (row: any): PomodoroSession => ({
  id: row.id,
  taskKey: row.task_key,
  sessionType: row.session_type,
  status: row.status,
  durationSeconds: row.duration_seconds,
  remainingSeconds: row.remaining_seconds,
  startedAt: row.started_at,
  endsAt: row.ends_at,
  actualSeconds: row.actual_seconds
});

export async function getActivePomodoro(): Promise<PomodoroSession | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<any>(
    "SELECT * FROM pomodoro_sessions WHERE status IN ('running', 'paused') ORDER BY id DESC LIMIT 1"
  );
  if (!row) return null;
  const session = mapSession(row);
  if (session.status === "running" && session.endsAt) {
    const remaining = getRemainingPomodoroSeconds(session.endsAt);
    if (remaining === 0) return completePomodoro(session.id);
    return { ...session, remainingSeconds: remaining };
  }
  return session;
}

export async function startPomodoro(
  taskKey: string | null,
  sessionType: PomodoroType,
  durationSeconds: number
): Promise<PomodoroSession> {
  validatePomodoroDuration(durationSeconds);
  const db = await getDatabase();
  const now = new Date();
  const endsAt = new Date(now.getTime() + durationSeconds * 1000);
  let id = 0;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "UPDATE pomodoro_sessions SET status = 'cancelled' WHERE status IN ('running', 'paused')"
    );
    const result = await db.runAsync(
      `INSERT INTO pomodoro_sessions
       (task_key, session_type, status, duration_seconds, remaining_seconds, started_at, ends_at, created_at)
       VALUES (?, ?, 'running', ?, ?, ?, ?, ?)`,
      [taskKey, sessionType, durationSeconds, durationSeconds, now.toISOString(), endsAt.toISOString(), now.toISOString()]
    );
    id = result.lastInsertRowId;
  });
  return {
    id, taskKey, sessionType, status: "running", durationSeconds,
    remainingSeconds: durationSeconds, startedAt: now.toISOString(), endsAt: endsAt.toISOString(), actualSeconds: 0
  };
}

export async function pausePomodoro(session: PomodoroSession): Promise<PomodoroSession> {
  const db = await getDatabase();
  const remaining = session.endsAt
    ? getRemainingPomodoroSeconds(session.endsAt)
    : session.remainingSeconds;
  await db.runAsync(
    "UPDATE pomodoro_sessions SET status = 'paused', remaining_seconds = ?, ends_at = NULL WHERE id = ? AND status = 'running'",
    [remaining, session.id]
  );
  return { ...session, status: "paused", remainingSeconds: remaining, endsAt: null };
}

export async function resumePomodoro(session: PomodoroSession): Promise<PomodoroSession> {
  validatePomodoroDuration(session.remainingSeconds);
  const now = new Date();
  const endsAt = new Date(now.getTime() + session.remainingSeconds * 1000);
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE pomodoro_sessions SET status = 'running', started_at = ?, ends_at = ? WHERE id = ? AND status = 'paused'",
    [now.toISOString(), endsAt.toISOString(), session.id]
  );
  return { ...session, status: "running", startedAt: now.toISOString(), endsAt: endsAt.toISOString() };
}

export async function completePomodoro(sessionId: number): Promise<PomodoroSession | null> {
  const db = await getDatabase();
  let completed: PomodoroSession | null = null;
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<any>("SELECT * FROM pomodoro_sessions WHERE id = ?", [sessionId]);
    if (!row || row.status !== "running") return;
    const session = mapSession(row);
    const actualSeconds = session.durationSeconds;
    await db.runAsync(
      "UPDATE pomodoro_sessions SET status = 'completed', remaining_seconds = 0, actual_seconds = ?, completed_at = ? WHERE id = ?",
      [actualSeconds, new Date().toISOString(), sessionId]
    );
    if (session.sessionType === "focus" && session.taskKey) {
      await db.runAsync(
        "UPDATE planned_tasks SET actual_minutes = actual_minutes + ? WHERE task_key = ?",
        [Math.floor(actualSeconds / 60), session.taskKey]
      );
    }
    if (session.sessionType === "focus") {
      await db.runAsync("UPDATE pomodoro_state SET completed_focus_cycles = completed_focus_cycles + 1 WHERE id = 1");
    }
    completed = { ...session, status: "completed", remainingSeconds: 0, actualSeconds };
  });
  return completed;
}

export async function cancelPomodoro(sessionId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE pomodoro_sessions SET status = 'cancelled', ends_at = NULL WHERE id = ? AND status IN ('running', 'paused')",
    [sessionId]
  );
}

export async function getCompletedFocusCycles(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ completed_focus_cycles: number }>(
    "SELECT completed_focus_cycles FROM pomodoro_state WHERE id = 1"
  );
  return row?.completed_focus_cycles ?? 0;
}

export async function getTodayTaskOptions(): Promise<Array<{ taskKey: string; label: string }>> {
  const db = await getDatabase();
  const activePlan = await getActiveWeeklyPlan();
  if (!activePlan) return [];
  const jsDay = new Date().getDay();
  const dayId = (["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const)[jsDay];
  const rows = await db.getAllAsync<{ task_key: string; subject: string; part: number }>(
    `SELECT task_key, subject, part FROM planned_tasks
     WHERE day_id = ? AND week_id = ?
     ORDER BY part`,
    [dayId, activePlan.weekId]
  );
  return rows.map(row => ({ taskKey: row.task_key, label: `${row.subject} · پارت ${row.part}` }));
}
