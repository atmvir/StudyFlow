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
      "INSERT INTO weekly_plans (week_id, week_title, schema_version, imported_at) VALUES (?, ?, ?, ?)",
      [plan.weekId, plan.weekTitle, plan.schemaVersion, new Date().toISOString()]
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

export async function listWeeklyPlans(): Promise<Array<{ weekId: string; weekTitle: string; importedAt: string }>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ week_id: string; week_title: string; imported_at: string }>(
    "SELECT week_id, week_title, imported_at FROM weekly_plans ORDER BY imported_at DESC"
  );
  return rows.map((row) => ({ weekId: row.week_id, weekTitle: row.week_title, importedAt: row.imported_at }));
}

export async function getTasksForDay(dayId: Weekday): Promise<TodayTask[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    task_key: string; part: number; subject: string; duration_minutes: number;
    description: string; targets_json: string | null; question_count: number | null;
    completed: number; actual_minutes: number;
  }>(
    `SELECT t.task_key, t.part, t.subject, t.duration_minutes, t.description,
            t.targets_json, t.question_count, t.completed, t.actual_minutes
     FROM planned_tasks t
     JOIN weekly_plans w ON w.week_id = t.week_id
     WHERE t.day_id = ? AND w.week_id = (
       SELECT week_id FROM weekly_plans ORDER BY imported_at DESC LIMIT 1
     )
     ORDER BY t.part ASC`,
    [dayId]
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
