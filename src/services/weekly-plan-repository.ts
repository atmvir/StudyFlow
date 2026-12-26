import { getDatabase } from "../database/database";
import type { WeeklyPlan, Weekday } from "../types/weekly-plan";

export interface TodayTask {
  taskKey: string;
  part: number;
  subject: string;
  durationMinutes: number;
  description: string;
  targets: string[];
  questionCount: number | null;
  completed: boolean;
  actualMinutes: number;
}

export async function importWeeklyPlan(plan: WeeklyPlan, replaceExisting = false): Promise<void> {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    const existing = await db.getFirstAsync<{ week_id: string }>(
      "SELECT week_id FROM weekly_plans WHERE week_id = ?",
      [plan.weekId]
    );

    if (existing && !replaceExisting) {
      throw new Error("این هفته از قبل وجود دارد. برای جایگزینی باید تأیید صریح انجام شود.");
    }

    const previousTasks = existing
      ? await db.getAllAsync<{ task_key: string; completed: number; actual_minutes: number }>(
          "SELECT task_key, completed, actual_minutes FROM planned_tasks WHERE week_id = ?",
          [plan.weekId]
        )
      : [];
    const history = new Map(previousTasks.map((task) => [task.task_key, task]));

    if (existing) {
      await db.runAsync("DELETE FROM weekly_plans WHERE week_id = ?", [plan.weekId]);
    }

    await db.runAsync(
      `INSERT INTO weekly_plans
        (week_id, week_title, schema_version, imported_at, week_start_date, week_end_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [plan.weekId, plan.weekTitle, plan.schemaVersion, new Date().toISOString(),
        plan.weekStartDate ?? null, plan.weekEndDate ?? null]
    );

    for (const day of plan.days) {
      await db.runAsync(
        "INSERT INTO planned_days (week_id, day_id) VALUES (?, ?)",
        [plan.weekId, day.dayId]
      );

      for (const task of day.tasks) {
        const taskKey = `${plan.weekId}:${task.id ?? `${day.dayId}:${task.part}:${task.subject}`}`;
        const previous = history.get(taskKey);
        await db.runAsync(
          `INSERT INTO planned_tasks
            (task_key, week_id, day_id, part, subject, duration_minutes, description, targets_json, question_count, completed, actual_minutes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            taskKey, plan.weekId, day.dayId, task.part, task.subject, task.durationMinutes,
            task.description, task.targets ? JSON.stringify(task.targets) : null,
            task.questionCount ?? null, previous?.completed ?? 0, previous?.actual_minutes ?? 0
          ]
        );
      }
    }
  });
}

export async function listWeeklyPlans(): Promise<Array<{
  weekId: string; weekTitle: string; importedAt: string;
  weekStartDate: string | null; weekEndDate: string | null;
}>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    week_id: string; week_title: string; imported_at: string;
    week_start_date: string | null; week_end_date: string | null;
  }>(
    "SELECT week_id, week_title, imported_at, week_start_date, week_end_date FROM weekly_plans ORDER BY imported_at DESC"
  );
  return rows.map((row) => ({
    weekId: row.week_id, weekTitle: row.week_title, importedAt: row.imported_at,
    weekStartDate: row.week_start_date, weekEndDate: row.week_end_date
  }));
}

export interface ActiveWeeklyPlan {
  weekId: string;
  weekTitle: string;
  weekStartDate: string | null;
  weekEndDate: string | null;
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function getActiveWeeklyPlan(date = new Date()): Promise<ActiveWeeklyPlan | null> {
  const db = await getDatabase();
  const today = getLocalDateKey(date);
  const matches = await db.getAllAsync<{
    week_id: string; week_title: string; week_start_date: string | null; week_end_date: string | null;
  }>(
    `SELECT week_id, week_title, week_start_date, week_end_date
     FROM weekly_plans
     WHERE week_start_date IS NOT NULL AND week_end_date IS NOT NULL
       AND week_start_date <= ? AND week_end_date >= ?
     ORDER BY week_start_date DESC`,
    [today, today]
  );
  if (matches.length > 1) {
    throw new Error("بازه تاریخ چند برنامه با هم تداخل دارد؛ تاریخ برنامه‌ها را اصلاح کن.");
  }
  if (matches.length === 1) {
    const row = matches[0];
    return { weekId: row.week_id, weekTitle: row.week_title,
      weekStartDate: row.week_start_date, weekEndDate: row.week_end_date };
  }

  // Backward compatibility: a single old plan can still be used until dates are added.
  const allPlans = await db.getAllAsync<{
    week_id: string; week_title: string; week_start_date: string | null; week_end_date: string | null;
  }>("SELECT week_id, week_title, week_start_date, week_end_date FROM weekly_plans");
  if (allPlans.length === 1 && !allPlans[0].week_start_date && !allPlans[0].week_end_date) {
    const row = allPlans[0];
    return { weekId: row.week_id, weekTitle: row.week_title,
      weekStartDate: null, weekEndDate: null };
  }
  return null;
}

export async function getTasksForDay(dayId: Weekday): Promise<TodayTask[]> {
  const db = await getDatabase();
  const activePlan = await getActiveWeeklyPlan();
  if (!activePlan) return [];
  const rows = await db.getAllAsync<{
    task_key: string; part: number; subject: string; duration_minutes: number;
    description: string; targets_json: string | null; question_count: number | null;
    completed: number; actual_minutes: number;
  }>(
    `SELECT t.task_key, t.part, t.subject, t.duration_minutes, t.description,
            t.targets_json, t.question_count, t.completed, t.actual_minutes
     FROM planned_tasks t
     WHERE t.day_id = ? AND t.week_id = ?
     ORDER BY t.part ASC`,
    [dayId, activePlan.weekId]
  );
  return rows.map((row) => ({
    taskKey: row.task_key,
    part: row.part,
    subject: row.subject,
    durationMinutes: row.duration_minutes,
    description: row.description,
    targets: row.targets_json ? JSON.parse(row.targets_json) as string[] : [],
    questionCount: row.question_count,
    completed: row.completed === 1,
    actualMinutes: row.actual_minutes
  }));
}

export async function setTaskCompleted(taskKey: string, completed: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE planned_tasks SET completed = ? WHERE task_key = ?",
    [completed ? 1 : 0, taskKey]
  );
}


export interface CatchUpTask {
  id: number;
  sourceTaskKey: string;
  weekId: string;
  subject: string;
  description: string;
  durationMinutes: number;
  createdAt: string;
  completed: boolean;
}

export async function moveTaskToCatchUp(taskKey: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    const task = await db.getFirstAsync<{
      task_key: string; week_id: string; subject: string;
      description: string; duration_minutes: number; completed: number;
    }>(
      "SELECT task_key, week_id, subject, description, duration_minutes, completed FROM planned_tasks WHERE task_key = ?",
      [taskKey]
    );
    if (!task) throw new Error("پارت موردنظر پیدا نشد.");
    if (task.completed === 1) throw new Error("پارت تکمیل‌شده را نمی‌توان به فهرست جبرانی منتقل کرد.");
    await db.runAsync(
      `INSERT OR IGNORE INTO catch_up_tasks
       (source_task_key, week_id, subject, description, duration_minutes, created_at, completed)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [task.task_key, task.week_id, task.subject, task.description, task.duration_minutes, new Date().toISOString()]
    );
  });
}

export async function getCatchUpTasks(weekId?: string): Promise<CatchUpTask[]> {
  const db = await getDatabase();
  const selectedWeekId = weekId ?? (await getActiveWeeklyPlan())?.weekId;
  if (!selectedWeekId) return [];
  const rows = await db.getAllAsync<any>(
    "SELECT id, source_task_key, week_id, subject, description, duration_minutes, created_at, completed FROM catch_up_tasks WHERE week_id = ? ORDER BY completed ASC, created_at ASC",
    [selectedWeekId]
  );
  return rows.map((row) => ({
    id: row.id,
    sourceTaskKey: row.source_task_key,
    weekId: row.week_id,
    subject: row.subject,
    description: row.description,
    durationMinutes: row.duration_minutes,
    createdAt: row.created_at,
    completed: row.completed === 1
  }));
}

export async function setCatchUpTaskCompleted(id: number, completed: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync("UPDATE catch_up_tasks SET completed = ? WHERE id = ?", [completed ? 1 : 0, id]);
}
