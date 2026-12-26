export function getCurrentWeekSaturday(date = new Date()): string {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceSaturday = (local.getDay() + 1) % 7;
  local.setDate(local.getDate() - daysSinceSaturday);
  const year = local.getFullYear();
  const month = String(local.getMonth() + 1).padStart(2, "0");
  const day = String(local.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
