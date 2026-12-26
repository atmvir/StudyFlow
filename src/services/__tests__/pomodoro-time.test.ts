import { getRemainingPomodoroSeconds, validatePomodoroDuration } from "../pomodoro-time";

describe("Pomodoro time calculations", () => {
  it("rounds a partial remaining second up", () => {
    const now = Date.parse("2026-12-26T10:00:00.000Z");
    expect(getRemainingPomodoroSeconds("2026-12-26T10:00:01.100Z", now)).toBe(2);
  });

  it("never returns a negative remaining duration", () => {
    const now = Date.parse("2026-12-26T10:00:00.000Z");
    expect(getRemainingPomodoroSeconds("2026-12-26T09:59:59.000Z", now)).toBe(0);
  });

  it("rejects invalid end timestamps", () => {
    expect(() => getRemainingPomodoroSeconds("not-a-date", 0)).toThrow("زمان پایان");
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 86401])(
    "rejects invalid durations: %s",
    duration => expect(() => validatePomodoroDuration(duration)).toThrow("مدت پومودورو")
  );

  it.each([1, 25 * 60, 24 * 60 * 60])(
    "accepts valid duration %s seconds",
    duration => expect(() => validatePomodoroDuration(duration)).not.toThrow()
  );
});
