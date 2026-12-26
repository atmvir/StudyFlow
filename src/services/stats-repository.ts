import { getDatabase } from "../database/database";
import type { Weekday } from "../types/weekly-plan";

export interface DayStudyStats {
  dayId: Weekday;
  plannedMinutes: number;
  actualMinutes: number;
  completedTasks: number;
  totalTasks: number;
}

export interface WeeklyStudyStats {
  weekId: string | null;
  weekTitle: string | null;
  days: DayStudyStats[];
  plannedMinutes: number;
  actualMinutes: number;
  completedTasks: number;
  totalTasks: number;
}

const DAY_ORDER: Weekday[] = ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"];

export async function getWeeklyStudyStats(): Promise<WeeklyStudyStats> {
  const db = await getDatabase();
  const plan = await db.getFirstAsync<{ week_id: string; week_title: string }>(
    "SELECT week_id, week_title FROM weekly_plans ORDER BY imported_at DESC LIMIT 1"
  );
  if (!plan) {
    return { weekId: null, weekTitle: null, days: [], plannedMinutes: 0, actualMinutes: 0, completedTasks: 0, totalTasks: 0 };
  }

  const rows = await db.getAllAsync<{
    day_id: Weekday;
    planned_minutes: number;
    actual_minutes: number;
    completed_tasks: number;
    total_tasks: number;
  }>(
    `SELECT day_id,
            COALESCE(SUM(duration_minutes), 0) AS planned_minutes,
            COALESCE(SUM(actual_minutes), 0) AS actual_minutes,
            COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed_tasks,
            COUNT(*) AS total_tasks
     FROM planned_tasks
     WHERE week_id = ?
     GROUP BY day_id`,
    [plan.week_id]
  );
  const byDay = new Map(rows.map(row => [row.day_id, row]));
  const days = DAY_ORDER.map(dayId => {
    const row = byDay.get(dayId);
    return {
      dayId,
      plannedMinutes: row?.planned_minutes ?? 0,
      actualMinutes: row?.actual_minutes ?? 0,
      completedTasks: row?.completed_tasks ?? 0,
      totalTasks: row?.total_tasks ?? 0
    };
  });

  return {
    weekId: plan.week_id,
    weekTitle: plan.week_title,
    days,
    plannedMinutes: days.reduce((sum, day) => sum + day.plannedMinutes, 0),
    actualMinutes: days.reduce((sum, day) => sum + day.actualMinutes, 0),
    completedTasks: days.reduce((sum, day) => sum + day.completedTasks, 0),
    totalTasks: days.reduce((sum, day) => sum + day.totalTasks, 0)
  };
}
