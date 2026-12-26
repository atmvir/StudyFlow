import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDatabase } from "../database/database";
import { getRoutineRemindersEnabled, setRoutineRemindersEnabled } from "./routine-reminders";

export const BACKUP_VERSION = 2;
const ROUTINE_REMINDERS_KEY = "studyflow.problem-routine-reminders.enabled";

type SqlValue = string | number | null;
type Row = Record<string, unknown>;

export interface StudyFlowBackup {
  backupVersion: 2;
  app: "StudyFlow";
  exportedAt: string;
  preferences: { routineRemindersEnabled: boolean };
  data: {
    weekly_plans: Row[];
    planned_days: Row[];
    planned_tasks: Row[];
    pomodoro_sessions: Row[];
    pomodoro_state: Row[];
    catch_up_tasks: Row[];
  };
}

export interface BackupValidation {
  success: boolean;
  data?: StudyFlowBackup;
  errors: string[];
}

const TABLE_COLUMNS: Record<keyof StudyFlowBackup["data"], string[]> = {
  weekly_plans: ["id", "week_id", "week_title", "schema_version", "imported_at", "week_start_date", "week_end_date"],
  planned_days: ["id", "week_id", "day_id"],
  planned_tasks: ["id", "task_key", "week_id", "day_id", "part", "subject", "duration_minutes", "description", "targets_json", "question_count", "completed", "actual_minutes"],
  pomodoro_sessions: ["id", "task_key", "session_type", "status", "duration_seconds", "remaining_seconds", "started_at", "ends_at", "completed_at", "actual_seconds", "created_at"],
  pomodoro_state: ["id", "completed_focus_cycles"],
  catch_up_tasks: ["id", "source_task_key", "week_id", "subject", "description", "duration_minutes", "created_at", "completed"]
};

function isRecord(value: unknown): value is Row {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): boolean {
  return value === null || typeof value === "string";
}

function isNumber(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value);
}

function validateTableRows(
  table: keyof StudyFlowBackup["data"],
  value: unknown,
  errors: string[]
): Row[] {
  if (!Array.isArray(value)) {
    errors.push(`بخش ${table} باید آرایه باشد.`);
    return [];
  }
  const rows: Row[] = [];
  value.forEach((item, index) => {
    if (!isRecord(item)) {
      errors.push(`${table}[${index}] باید object باشد.`);
      return;
    }
    const row = item;
    const required = TABLE_COLUMNS[table];
    if (required.some(column => !(column in row))) {
      errors.push(`${table}[${index}] فیلدهای ضروری را ندارد.`);
      return;
    }
    const stringFields: Record<string, string[]> = {
      weekly_plans: ["week_id", "week_title", "imported_at"],
      planned_days: ["week_id", "day_id"],
      planned_tasks: ["task_key", "week_id", "day_id", "subject", "description"],
      pomodoro_sessions: ["session_type", "status", "created_at"],
      pomodoro_state: [],
      catch_up_tasks: ["source_task_key", "week_id", "subject", "description", "created_at"]
    };
    const nullableStringFields: Record<string, string[]> = {
      weekly_plans: ["week_start_date", "week_end_date"],
      planned_days: [],
      planned_tasks: ["targets_json"],
      pomodoro_sessions: ["task_key", "started_at", "ends_at", "completed_at"],
      pomodoro_state: [],
      catch_up_tasks: []
    };
    const numericFields: Record<string, string[]> = {
      weekly_plans: ["id", "schema_version"],
      planned_days: ["id"],
      planned_tasks: ["id", "part", "duration_minutes", "completed", "actual_minutes"],
      pomodoro_sessions: ["id", "duration_seconds", "remaining_seconds", "actual_seconds"],
      pomodoro_state: ["id", "completed_focus_cycles"],
      catch_up_tasks: ["id", "duration_minutes", "completed"]
    };
    const nullableNumericFields: Record<string, string[]> = {
      weekly_plans: [],
      planned_days: [],
      planned_tasks: ["question_count"],
      pomodoro_sessions: [],
      pomodoro_state: [],
      catch_up_tasks: []
    };
    if (stringFields[table].some(key => typeof row[key] !== "string") ||
        nullableStringFields[table].some(key => !isNullableString(row[key])) ||
        numericFields[table].some(key => !isNumber(row[key])) ||
        nullableNumericFields[table].some(key => row[key] !== null && !isNumber(row[key]))) {
      errors.push(`${table}[${index}] نوع یک یا چند فیلد نامعتبر است.`);
      return;
    }
    if (numericFields[table].some(key => !Number.isInteger(row[key] as number)) ||
        nullableNumericFields[table].some(key => row[key] !== null && !Number.isInteger(row[key] as number))) {
      errors.push(`${table}[${index}] فیلد عددی باید عدد صحیح باشد.`);
      return;
    }
    rows.push(row);
  });
  return rows;
}

export function parseStudyFlowBackup(json: string): BackupValidation {
  let input: unknown;
  try {
    input = JSON.parse(json) as unknown;
  } catch {
    return { success: false, errors: ["فایل پشتیبان JSON معتبر نیست."] };
  }
  if (!isRecord(input)) return { success: false, errors: ["ساختار فایل پشتیبان نامعتبر است."] };
  const errors: string[] = [];
  if (input.backupVersion !== 1 && input.backupVersion !== BACKUP_VERSION) errors.push("نسخه فایل پشتیبان پشتیبانی نمی‌شود.");
  if (input.app !== "StudyFlow") errors.push("این فایل متعلق به StudyFlow نیست.");
  if (!isRecord(input.preferences) || typeof input.preferences.routineRemindersEnabled !== "boolean") {
    errors.push("تنظیمات یادآورها در فایل پشتیبان نامعتبر است.");
  }
  if (!isRecord(input.data)) errors.push("بخش داده‌های فایل پشتیبان وجود ندارد.");
  if (errors.length) return { success: false, errors };

  const source = input.data as Row;
  // Version 1 backups predate explicit calendar dates.
  if (input.backupVersion === 1 && Array.isArray(source.weekly_plans)) {
    source.weekly_plans = source.weekly_plans.map((row: unknown) =>
      isRecord(row) ? { ...row, week_start_date: null, week_end_date: null } : row
    );
  }
  const data = {} as StudyFlowBackup["data"];
  (Object.keys(TABLE_COLUMNS) as Array<keyof StudyFlowBackup["data"]>).forEach(table => {
    data[table] = validateTableRows(table, source[table], errors);
  });

  const isValidIsoDate = (value: unknown): value is string =>
    typeof value === "string" &&
    /^\\d{4}-\\d{2}-\\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value + "T00:00:00Z")) &&
    new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;

  data.weekly_plans.forEach((row, index) => {
    const start = row.week_start_date;
    const end = row.week_end_date;
    if (start === null && end === null) return;
    if (!isValidIsoDate(start) || !isValidIsoDate(end)) {
      errors.push(`weekly_plans[${index}] تاریخ شروع یا پایان نامعتبر دارد.`);
      return;
    }
    const span = (Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000;
    if (span !== 6 || new Date(start + "T00:00:00Z").getUTCDay() !== 6) {
      errors.push(`weekly_plans[${index}] باید بازه‌ای از شنبه تا جمعه داشته باشد.`);
    }
  });
  if (data.pomodoro_state.length !== 1 || data.pomodoro_state[0]?.id !== 1) {
    errors.push("وضعیت پومودورو باید دقیقاً یک رکورد معتبر داشته باشد.");
  }
  const weekIds = new Set(data.weekly_plans.map(row => row.week_id));
  if (weekIds.size !== data.weekly_plans.length) errors.push("شناسه هفته تکراری است.");
  if (data.planned_days.some(row => !weekIds.has(row.week_id as string))) errors.push("روزهایی وجود دارند که برنامه هفتگی متناظر ندارند.");
  const dayKeys = new Set(data.planned_days.map(row => `${row.week_id}::${row.day_id}`));
  if (dayKeys.size !== data.planned_days.length) errors.push("روز تکراری در فایل پشتیبان وجود دارد.");
  if (data.catch_up_tasks.some(row => !weekIds.has(row.week_id as string))) errors.push("وظایف جبرانی به برنامه هفتگی ناموجود متصل هستند.");
  const catchUpKeys = new Set(data.catch_up_tasks.map(row => row.source_task_key));
  if (catchUpKeys.size !== data.catch_up_tasks.length) errors.push("شناسه وظیفه جبرانی تکراری است.");
  if (data.planned_tasks.some(row => !dayKeys.has(`${row.week_id}::${row.day_id}`))) errors.push("پارت‌هایی وجود دارند که روز متناظر ندارند.");
  const taskKeys = new Set(data.planned_tasks.map(row => row.task_key));
  if (taskKeys.size !== data.planned_tasks.length) errors.push("شناسه پارت تکراری است.");
  if (data.pomodoro_sessions.some(row => row.task_key !== null && !taskKeys.has(row.task_key as string))) errors.push("جلسه پومودورو به پارت ناموجود متصل است.");
  if (data.weekly_plans.some(row => (row.schema_version as number) !== 1)) errors.push("نسخه یکی از برنامه‌های هفتگی پشتیبانی نمی‌شود.");
  if (data.pomodoro_sessions.some(row =>
    !["focus", "short_break", "long_break"].includes(row.session_type as string) ||
    !["running", "paused", "completed", "cancelled"].includes(row.status as string)
  )) errors.push("نوع یا وضعیت یک جلسه پومودورو نامعتبر است.");
  if (data.planned_tasks.some(row => ![0, 1].includes(row.completed as number)) ||
      data.catch_up_tasks.some(row => ![0, 1].includes(row.completed as number))) {
    errors.push("وضعیت تکمیل یک یا چند پارت نامعتبر است.");
  }

  if (errors.length) return { success: false, errors };
  return {
    success: true,
    data: {
      backupVersion: 2,
      app: "StudyFlow",
      exportedAt: typeof input.exportedAt === "string" ? input.exportedAt : "",
      preferences: { routineRemindersEnabled: (input.preferences as Row).routineRemindersEnabled as boolean },
      data
    },
    errors: []
  };
}

export async function createStudyFlowBackup(): Promise<string> {
  const db = await getDatabase();
  let data!: StudyFlowBackup["data"];
  await db.withTransactionAsync(async () => {
    data = {
      weekly_plans: await db.getAllAsync<Row>("SELECT * FROM weekly_plans ORDER BY id"),
      planned_days: await db.getAllAsync<Row>("SELECT * FROM planned_days ORDER BY id"),
      planned_tasks: await db.getAllAsync<Row>("SELECT * FROM planned_tasks ORDER BY id"),
      pomodoro_sessions: await db.getAllAsync<Row>("SELECT * FROM pomodoro_sessions ORDER BY id"),
      pomodoro_state: await db.getAllAsync<Row>("SELECT * FROM pomodoro_state ORDER BY id"),
      catch_up_tasks: await db.getAllAsync<Row>("SELECT * FROM catch_up_tasks ORDER BY id")
    };
  });
  const backup: StudyFlowBackup = {
    backupVersion: BACKUP_VERSION,
    app: "StudyFlow",
    exportedAt: new Date().toISOString(),
    preferences: { routineRemindersEnabled: await getRoutineRemindersEnabled() },
    data
  };
  return JSON.stringify(backup, null, 2);
}

export async function restoreStudyFlowBackup(backup: StudyFlowBackup): Promise<string[]> {
  const db = await getDatabase();
  await db.execAsync("PRAGMA foreign_keys = ON;");
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM pomodoro_sessions");
    await db.runAsync("DELETE FROM catch_up_tasks");
    await db.runAsync("DELETE FROM planned_tasks");
    await db.runAsync("DELETE FROM planned_days");
    await db.runAsync("DELETE FROM weekly_plans");
    await db.runAsync("DELETE FROM pomodoro_state");

    const insertRows = async (table: keyof StudyFlowBackup["data"]) => {
      const columns = TABLE_COLUMNS[table];
      const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
      for (const row of backup.data[table]) {
        const values = columns.map(column => row[column] as SqlValue);
        await db.runAsync(sql, values);
      }
    };

    await insertRows("weekly_plans");
    await insertRows("planned_days");
    await insertRows("planned_tasks");
    await insertRows("pomodoro_sessions");
    await insertRows("pomodoro_state");
    await insertRows("catch_up_tasks");
  });

  const warnings: string[] = [];
  await AsyncStorage.setItem(ROUTINE_REMINDERS_KEY, String(backup.preferences.routineRemindersEnabled));
  try {
    await setRoutineRemindersEnabled(backup.preferences.routineRemindersEnabled);
  } catch (error) {
    warnings.push(error instanceof Error ? error.message : "بازیابی تنظیمات اعلان‌ها ناموفق بود.");
  }
  return warnings;
}
