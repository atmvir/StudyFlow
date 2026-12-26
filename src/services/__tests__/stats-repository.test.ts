jest.mock("../../database/database", () => ({ getDatabase: jest.fn() }));
jest.mock("../weekly-plan-repository", () => ({ getActiveWeeklyPlan: jest.fn() }));

import { aggregateWeeklyStudyStats } from "../stats-repository";

describe("weekly study statistics aggregation", () => {
  it("returns an empty result when there is no active plan", () => {
    expect(aggregateWeeklyStudyStats(null, [])).toEqual({
      weekId: null,
      weekTitle: null,
      days: [],
      plannedMinutes: 0,
      actualMinutes: 0,
      completedTasks: 0,
      totalTasks: 0
    });
  });

  it("aggregates planned time, actual time, and completed tasks", () => {
    const result = aggregateWeeklyStudyStats(
      { weekId: "week-1", weekTitle: "Week 1" },
      [
        { day_id: "saturday", planned_minutes: 90, actual_minutes: 50, completed_tasks: 1, total_tasks: 2 },
        { day_id: "monday", planned_minutes: 60, actual_minutes: 60, completed_tasks: 2, total_tasks: 2 }
      ]
    );
    expect(result.weekId).toBe("week-1");
    expect(result.plannedMinutes).toBe(150);
    expect(result.actualMinutes).toBe(110);
    expect(result.completedTasks).toBe(3);
    expect(result.totalTasks).toBe(4);
  });

  it("returns all weekdays in Saturday-to-Friday order and zeroes for missing days", () => {
    const result = aggregateWeeklyStudyStats(
      { weekId: "week-1", weekTitle: "Week 1" },
      [{ day_id: "friday", planned_minutes: 30, actual_minutes: 25, completed_tasks: 1, total_tasks: 1 }]
    );
    expect(result.days.map(day => day.dayId)).toEqual([
      "saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"
    ]);
    expect(result.days[0]).toMatchObject({
      plannedMinutes: 0, actualMinutes: 0, completedTasks: 0, totalTasks: 0
    });
    expect(result.days[6]).toMatchObject({
      plannedMinutes: 30, actualMinutes: 25, completedTasks: 1, totalTasks: 1
    });
  });
});
