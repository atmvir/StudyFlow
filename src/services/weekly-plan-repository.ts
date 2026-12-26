import { getDatabase } from "../database/database";
import type { WeeklyPlan } from "../types/weekly-plan";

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
        const taskKey = task.id ?? `${plan.weekId}:${day.dayId}:${task.part}:${task.subject}`;
        await db.runAsync(
          `INSERT INTO planned_tasks
            (task_key, week_id, day_id, part, subject, duration_minutes, description, targets_json, question_count)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            taskKey,
            plan.weekId,
            day.dayId,
            task.part,
            task.subject,
            task.durationMinutes,
            task.description,
            task.targets ? JSON.stringify(task.targets) : null,
            task.questionCount ?? null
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
  return rows.map((row) => ({
    weekId: row.week_id,
    weekTitle: row.week_title,
    importedAt: row.imported_at
  }));
}
