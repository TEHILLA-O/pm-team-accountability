const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function todayISO(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function diffDays(later: string, earlier: string): number {
  const ms = parseISODate(later).getTime() - parseISODate(earlier).getTime();
  return Math.round(ms / 86_400_000);
}

export function startOfWeek(iso: string): string {
  const date = parseISODate(iso);
  const day = date.getUTCDay();
  const distance = day === 0 ? 6 : day - 1;
  date.setUTCDate(date.getUTCDate() - distance);
  return date.toISOString().slice(0, 10);
}

export function formatDay(iso: string): string {
  const date = parseISODate(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

export function formatDayWithYear(iso: string): string {
  const date = parseISODate(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function duePhrase(due: string, today: string): string {
  const days = diffDays(due, today);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `Due in ${days} days`;
  if (days === -1) return "1 day past";
  return `${Math.abs(days)} days past`;
}
