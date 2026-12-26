export type Weekday =
  | "saturday"
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday";

export interface PlannedTask {
  id?: string;
  part: number;
  subject: string;
  durationMinutes: number;
  description: string;
  targets?: string[];
  questionCount?: number;
}

export interface PlannedDay {
  dayId: Weekday;
  tasks: PlannedTask[];
}

export interface WeeklyPlan {
  schemaVersion: 1;
  weekId: string;
  weekTitle: string;
  /** Inclusive local calendar dates, Saturday through Friday. */
  weekStartDate?: string;
  weekEndDate?: string;
  days: PlannedDay[];
}
