export interface WeeklyPlanDateRecord {
  week_id: string;
  week_title: string;
  week_start_date: string | null;
  week_end_date: string | null;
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

/** Select exactly one plan covering the given device-local calendar date. */
export function selectActiveWeeklyPlan(
  plans: WeeklyPlanDateRecord[],
  date = new Date()
): ActiveWeeklyPlan | null {
  const today = getLocalDateKey(date);
  const matches = plans.filter(plan =>
    plan.week_start_date !== null &&
    plan.week_end_date !== null &&
    plan.week_start_date <= today &&
    plan.week_end_date >= today
  );
  if (matches.length > 1) {
    throw new Error("بازه تاریخ چند برنامه با هم تداخل دارد؛ تاریخ برنامه‌ها را اصلاح کن.");
  }
  if (matches.length === 1) {
    const row = matches[0];
    return {
      weekId: row.week_id,
      weekTitle: row.week_title,
      weekStartDate: row.week_start_date,
      weekEndDate: row.week_end_date
    };
  }
  if (
    plans.length === 1 &&
    plans[0].week_start_date === null &&
    plans[0].week_end_date === null
  ) {
    const row = plans[0];
    return {
      weekId: row.week_id,
      weekTitle: row.week_title,
      weekStartDate: null,
      weekEndDate: null
    };
  }
  return null;
}
