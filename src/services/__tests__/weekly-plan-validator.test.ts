import { parseWeeklyPlanJson, validateWeeklyPlan } from "../weekly-plan-validator";

const validPlan = () => ({
  schemaVersion: 1,
  weekId: "week-2026-12-26",
  weekTitle: "برنامه هفته",
  weekStartDate: "2026-12-26",
  weekEndDate: "2027-01-01",
  days: [
    {
      dayId: "saturday",
      tasks: [
        { id: "math-1", part: 1, subject: "ریاضی", durationMinutes: 45, description: "تمرین", targets: ["تابع"], questionCount: 20 }
      ]
    }
  ]
});

describe("weekly plan validation", () => {
  it("accepts a complete Saturday-to-Friday plan", () => {
    const result = validateWeeklyPlan(validPlan());
    expect(result.success).toBe(true);
    expect(result.data?.weekStartDate).toBe("2026-12-26");
    expect(result.data?.weekEndDate).toBe("2027-01-01");
  });

  it("rejects a seven-day range that does not start on Saturday", () => {
    const plan = validPlan();
    plan.weekStartDate = "2026-12-27";
    plan.weekEndDate = "2027-01-02";
    const result = validateWeeklyPlan(plan);
    expect(result.success).toBe(false);
    expect(result.errors.join(" ")).toContain("شنبه");
  });

  it("rejects a date range that is not exactly seven days", () => {
    const plan = validPlan();
    plan.weekEndDate = "2027-01-02";
    const result = validateWeeklyPlan(plan);
    expect(result.success).toBe(false);
    expect(result.errors.join(" ")).toContain("دقیقاً ۷ روز");
  });

  it("rejects impossible calendar dates", () => {
    const plan = validPlan();
    plan.weekStartDate = "2026-02-30";
    plan.weekEndDate = "2026-03-08";
    expect(validateWeeklyPlan(plan).success).toBe(false);
  });

  it("requires start and end dates together", () => {
    const plan = validPlan();
    delete (plan as Partial<typeof plan>).weekEndDate;
    const result = validateWeeklyPlan(plan);
    expect(result.success).toBe(false);
    expect(result.errors.join(" ")).toContain("باید با هم");
  });

  it("rejects duplicate weekdays", () => {
    const plan = validPlan();
    plan.days.push({ dayId: "saturday", tasks: [] });
    expect(validateWeeklyPlan(plan).success).toBe(false);
  });

  it("returns a validation error for malformed JSON", () => {
    expect(parseWeeklyPlanJson("{")).toMatchObject({ success: false });
  });

  it("keeps backward compatibility for plans without calendar dates", () => {
    const plan = validPlan();
    delete (plan as Partial<typeof plan>).weekStartDate;
    delete (plan as Partial<typeof plan>).weekEndDate;
    const result = validateWeeklyPlan(plan);
    expect(result.success).toBe(true);
    expect(result.data?.weekStartDate).toBeUndefined();
  });
});
