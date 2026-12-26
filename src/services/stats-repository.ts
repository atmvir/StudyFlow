import { getDatabase } from "../database/database";
import { getActiveWeeklyPlan } from "./weekly-plan-repository";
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

export interface WeeklyStudyStatsRow {
  day_id: Weekday;
  planned_minutes: number;
  actual_minutes: number;
  completed_tasks: number;
  total_tasks: number;
}

export function aggregateWeeklyStudyStats(
  plan: { weekId: string; weekTitle: string } | null,
  rows: WeeklyStudyStatsRow[]
): WeeklyStudyStats {
  if (!plan) {
    return {
      weekId: null, weekTitle: null, days: [],
      plannedMinutes: 0, actualMinutes: 0, completedTasks: 0, totalTasks: 0
    };
  }
  return aggregateWeeklyStudyStats(plan, rows);
}
