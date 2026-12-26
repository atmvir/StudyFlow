import type { PlannedDay, PlannedTask, WeeklyPlan, Weekday } from "../types/weekly-plan";

const WEEKDAYS: Weekday[] = [
  "saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"
];

export interface ValidationResult {
  success: boolean;
  data?: WeeklyPlan;
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateWeeklyPlan(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(input)) {
    return { success: false, errors: ["ریشه فایل باید یک JSON object باشد."] };
  }

  if (input.schemaVersion !== 1) errors.push("schemaVersion باید برابر 1 باشد.");
  if (!isNonEmptyString(input.weekId)) errors.push("weekId باید یک رشته غیرخالی باشد.");
  if (!isNonEmptyString(input.weekTitle)) errors.push("weekTitle باید یک رشته غیرخالی باشد.");
  const startDate = input.weekStartDate;
  const endDate = input.weekEndDate;
  const validDate = (value: unknown): value is string =>
    typeof value === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value + "T00:00:00Z")) &&
    new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
  if ((startDate === undefined) !== (endDate === undefined)) {
    errors.push("weekStartDate و weekEndDate باید با هم وارد شوند.");
  } else if (startDate !== undefined && endDate !== undefined) {
    if (!validDate(startDate) || !validDate(endDate)) {
      errors.push("تاریخ شروع و پایان باید با قالب YYYY-MM-DD معتبر باشند.");
    } else {
      const span = (Date.parse(endDate + "T00:00:00Z") - Date.parse(startDate + "T00:00:00Z")) / 86400000;
      if (span !== 6) errors.push("بازه برنامه باید دقیقاً ۷ روز، از شنبه تا جمعه، باشد.");
      const startDay = new Date(startDate + "T00:00:00Z").getUTCDay();
      if (startDay !== 6) errors.push("weekStartDate باید تاریخ شنبه باشد.");
    }
  }
  if (!Array.isArray(input.days)) errors.push("days باید آرایه باشد.");

  const seenDays = new Set<string>();
  const days: PlannedDay[] = [];

  if (Array.isArray(input.days)) {
    input.days.forEach((rawDay, dayIndex) => {
      const prefix = `days[${dayIndex}]`;
      if (!isRecord(rawDay)) {
        errors.push(`${prefix} باید object باشد.`);
        return;
      }

      const dayId = rawDay.dayId;
      if (typeof dayId !== "string" || !WEEKDAYS.includes(dayId as Weekday)) {
        errors.push(`${prefix}.dayId نامعتبر است.`);
      } else if (seenDays.has(dayId)) {
        errors.push(`روز ${dayId} بیش از یک بار تکرار شده است.`);
      } else {
        seenDays.add(dayId);
      }

      if (!Array.isArray(rawDay.tasks)) {
        errors.push(`${prefix}.tasks باید آرایه باشد.`);
        return;
      }

      const tasks: PlannedTask[] = [];
      rawDay.tasks.forEach((rawTask, taskIndex) => {
        const taskPrefix = `${prefix}.tasks[${taskIndex}]`;
        if (!isRecord(rawTask)) {
          errors.push(`${taskPrefix} باید object باشد.`);
          return;
        }

        const { id, part, subject, durationMinutes, description, targets, questionCount } = rawTask;
        if (id !== undefined && !isNonEmptyString(id)) errors.push(`${taskPrefix}.id نامعتبر است.`);
        if (!Number.isInteger(part) || (part as number) < 1) errors.push(`${taskPrefix}.part باید عدد صحیح مثبت باشد.`);
        if (!isNonEmptyString(subject)) errors.push(`${taskPrefix}.subject الزامی است.`);
        if (!Number.isInteger(durationMinutes) || (durationMinutes as number) < 1 || (durationMinutes as number) > 1440) {
          errors.push(`${taskPrefix}.durationMinutes باید عدد صحیح بین 1 تا 1440 باشد.`);
        }
        if (typeof description !== "string") errors.push(`${taskPrefix}.description باید رشته باشد.`);
        if (targets !== undefined && (!Array.isArray(targets) || !targets.every(isNonEmptyString))) {
          errors.push(`${taskPrefix}.targets باید آرایه‌ای از رشته‌های غیرخالی باشد.`);
        }
        if (questionCount !== undefined && (!Number.isInteger(questionCount) || (questionCount as number) < 0)) {
          errors.push(`${taskPrefix}.questionCount باید عدد صحیح نامنفی باشد.`);
        }

        if (
          (id === undefined || isNonEmptyString(id)) &&
          Number.isInteger(part) && (part as number) >= 1 &&
          isNonEmptyString(subject) &&
          Number.isInteger(durationMinutes) && (durationMinutes as number) >= 1 && (durationMinutes as number) <= 1440 &&
          typeof description === "string" &&
          (targets === undefined || (Array.isArray(targets) && targets.every(isNonEmptyString))) &&
          (questionCount === undefined || (Number.isInteger(questionCount) && (questionCount as number) >= 0))
        ) {
          tasks.push({
            ...(id === undefined ? {} : { id }),
            part: part as number,
            subject,
            durationMinutes: durationMinutes as number,
            description,
            ...(targets === undefined ? {} : { targets: targets as string[] }),
            ...(questionCount === undefined ? {} : { questionCount: questionCount as number })
          });
        }
      });

      if (typeof dayId === "string" && WEEKDAYS.includes(dayId as Weekday)) {
        days.push({ dayId: dayId as Weekday, tasks });
      }
    });
  }

  if (errors.length > 0) return { success: false, errors };

  return {
    success: true,
    data: {
      schemaVersion: 1,
      weekId: input.weekId as string,
      weekTitle: input.weekTitle as string,
      ...(typeof startDate === "string" && typeof endDate === "string"
        ? { weekStartDate: startDate, weekEndDate: endDate }
        : {}),
      days
    },
    errors: []
  };
}

export function parseWeeklyPlanJson(jsonText: string): ValidationResult {
  try {
    return validateWeeklyPlan(JSON.parse(jsonText) as unknown);
  } catch {
    return { success: false, errors: ["فایل JSON معتبر نیست یا ساختار آن قابل خواندن نیست."] };
  }
}
