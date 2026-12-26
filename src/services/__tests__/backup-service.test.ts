jest.mock("../../database/database", () => ({ getDatabase: jest.fn() }));
jest.mock("../routine-reminders", () => ({
  getRoutineRemindersEnabled: jest.fn(),
  setRoutineRemindersEnabled: jest.fn()
}));
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

import { parseStudyFlowBackup } from "../backup-service";

const validV2Backup = () => ({
  backupVersion: 2,
  app: "StudyFlow",
  exportedAt: "2026-12-26T10:00:00.000Z",
  preferences: { routineRemindersEnabled: false },
  data: {
    weekly_plans: [{
      id: 1,
      week_id: "week-1",
      week_title: "Week 1",
      schema_version: 1,
      imported_at: "2026-12-26T10:00:00.000Z",
      week_start_date: "2026-12-26",
      week_end_date: "2027-01-01"
    }],
    planned_days: [{ id: 1, week_id: "week-1", day_id: "saturday" }],
    planned_tasks: [{
      id: 1,
      task_key: "week-1:task-1",
      week_id: "week-1",
      day_id: "saturday",
      part: 1,
      subject: "Math",
      duration_minutes: 45,
      description: "",
      targets_json: null,
      question_count: null,
      completed: 0,
      actual_minutes: 0
    }],
    pomodoro_sessions: [],
    pomodoro_state: [{ id: 1, completed_focus_cycles: 0 }],
    catch_up_tasks: []
  }
});

describe("StudyFlow backup validation", () => {
  it("accepts a complete v2 backup, including nullable question_count", () => {
    const result = parseStudyFlowBackup(JSON.stringify(validV2Backup()));
    expect(result.success).toBe(true);
    expect(result.data?.backupVersion).toBe(2);
  });

  it("normalizes a legacy v1 plan by adding null calendar dates", () => {
    const legacy: any = validV2Backup();
    legacy.backupVersion = 1;
    delete (legacy.data.weekly_plans[0] as Partial<typeof legacy.data.weekly_plans[0]>).week_start_date;
    delete (legacy.data.weekly_plans[0] as Partial<typeof legacy.data.weekly_plans[0]>).week_end_date;
    const result = parseStudyFlowBackup(JSON.stringify(legacy));
    expect(result.success).toBe(true);
    expect(result.data?.data.weekly_plans[0].week_start_date).toBeNull();
    expect(result.data?.backupVersion).toBe(2);
  });

  it("rejects malformed JSON", () => {
    expect(parseStudyFlowBackup("{")).toMatchObject({ success: false });
  });

  it("rejects a task whose parent day does not exist", () => {
    const backup: any = validV2Backup();
    backup.data.planned_tasks[0].day_id = "friday";
    const result = parseStudyFlowBackup(JSON.stringify(backup));
    expect(result.success).toBe(false);
    expect(result.errors.join(" ")).toContain("روز متناظر");
  });

  it("rejects a week with an invalid date range", () => {
    const backup: any = validV2Backup();
    backup.data.weekly_plans[0].week_end_date = "2027-01-03";
    const result = parseStudyFlowBackup(JSON.stringify(backup));
    expect(result.success).toBe(false);
    expect(result.errors.join(" ")).toContain("شنبه تا جمعه");
  });

  it("rejects dangling catch-up weeks", () => {
    const backup: any = validV2Backup();
    backup.data.catch_up_tasks.push({
      id: 1,
      source_task_key: "orphan-task",
      week_id: "missing-week",
      subject: "Math",
      description: "",
      duration_minutes: 30,
      created_at: "2026-12-26T10:00:00.000Z",
      completed: 0
    });
    const result = parseStudyFlowBackup(JSON.stringify(backup));
    expect(result.success).toBe(false);
    expect(result.errors.join(" ")).toContain("وظایف جبرانی");
  });
});
