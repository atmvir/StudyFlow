import { selectActiveWeeklyPlan, type WeeklyPlanDateRecord } from "../weekly-plan-selection";

const plan = (
  week_id: string,
  week_start_date: string | null,
  week_end_date: string | null
): WeeklyPlanDateRecord => ({
  week_id,
  week_title: week_id,
  week_start_date,
  week_end_date
});

describe("active weekly plan selection", () => {
  const currentWeek = plan("current", "2026-12-26", "2027-01-01");

  it("selects the plan on its first day", () => {
    expect(selectActiveWeeklyPlan([currentWeek], new Date(2026, 11, 26))?.weekId).toBe("current");
  });

  it("selects the plan on its final day", () => {
    expect(selectActiveWeeklyPlan([currentWeek], new Date(2027, 0, 1))?.weekId).toBe("current");
  });

  it("does not activate a future plan early", () => {
    expect(selectActiveWeeklyPlan([currentWeek], new Date(2026, 11, 25))).toBeNull();
  });

  it("does not activate a previous plan after its end date", () => {
    expect(selectActiveWeeklyPlan([currentWeek], new Date(2027, 0, 2))).toBeNull();
  });

  it("rejects overlapping active plans instead of guessing", () => {
    const overlapping = plan("overlap", "2026-12-31", "2027-01-06");
    expect(() => selectActiveWeeklyPlan([currentWeek, overlapping], new Date(2026, 11, 31)))
      .toThrow("تداخل");
  });

  it("supports one legacy plan without dates", () => {
    expect(selectActiveWeeklyPlan([plan("legacy", null, null)], new Date(2026, 11, 26))?.weekId)
      .toBe("legacy");
  });

  it("does not guess between multiple legacy plans without dates", () => {
    expect(selectActiveWeeklyPlan([
      plan("legacy-a", null, null),
      plan("legacy-b", null, null)
    ], new Date(2026, 11, 26))).toBeNull();
  });
});
