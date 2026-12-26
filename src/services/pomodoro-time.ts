const MAX_POMODORO_DURATION_SECONDS = 24 * 60 * 60;

export function getRemainingPomodoroSeconds(endsAt: string, nowMs = Date.now()): number {
  const endMs = Date.parse(endsAt);
  if (!Number.isFinite(endMs)) {
    throw new Error("زمان پایان پومودورو معتبر نیست.");
  }
  return Math.max(0, Math.ceil((endMs - nowMs) / 1000));
}

export function validatePomodoroDuration(durationSeconds: number): void {
  if (
    !Number.isInteger(durationSeconds) ||
    durationSeconds < 1 ||
    durationSeconds > MAX_POMODORO_DURATION_SECONDS
  ) {
    throw new Error("مدت پومودورو باید عدد صحیحی بین ۱ ثانیه و ۲۴ ساعت باشد.");
  }
}
