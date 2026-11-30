const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** "August 8th" -> { month: 7, day: 8 } */
export function parseBirthday(s?: string): { month: number; day: number } | null {
  if (!s) return null;
  const m = s.toLowerCase().match(/([a-z]+)\s+(\d{1,2})/);
  if (!m) return null;
  const month = MONTHS.findIndex((x) => x.startsWith(m[1].slice(0, 3)));
  if (month < 0) return null;
  return { month, day: Number(m[2]) };
}

/** Days until the next occurrence (0 = today). */
export function daysUntil(b: { month: number; day: number }, now = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), b.month, b.day);
  if (next < today) next = new Date(now.getFullYear() + 1, b.month, b.day);
  return Math.round((next.getTime() - today.getTime()) / 864e5);
}

export const monthName = (m: number) => MONTHS[m][0].toUpperCase() + MONTHS[m].slice(1);

/** Next daily / weekly reset (global server: 13:00 UTC-7 = 20:00 UTC, weekly on Monday). */
export function nextResets(now = Date.now(), utcHour = 20) {
  const d = new Date(now);
  const daily = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), utcHour));
  if (daily.getTime() <= now) daily.setUTCDate(daily.getUTCDate() + 1);
  const weekly = new Date(daily);
  // Monday reset in UTC-7 terms: 20:00 UTC Monday
  while (weekly.getUTCDay() !== 1) weekly.setUTCDate(weekly.getUTCDate() + 1);
  return { daily: daily.getTime(), weekly: weekly.getTime() };
}

export function countdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d ? `${d}d ` : ''}${p(h)}:${p(m)}:${p(sec)}`;
}
