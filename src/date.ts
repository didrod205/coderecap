// Pure, timezone-free calendar math. We deliberately avoid the `Date` object so
// results are deterministic and reflect the *author-local* day the commit was
// made, exactly as encoded in the ISO string — never the machine running this.

/** Weekday for a Y-M-D using Sakamoto's algorithm. 0=Sunday … 6=Saturday. */
export function dayOfWeek(y: number, m: number, d: number): number {
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  const yy = m < 3 ? y - 1 : y;
  return (yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) + t[m - 1]! + d) % 7;
}

/** A monotonic day number (days since 1970-01-01). Consecutive days differ by 1. */
export function toOrdinal(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  const jdn =
    d +
    Math.floor((153 * mm + 2) / 5) +
    365 * yy +
    Math.floor(yy / 4) -
    Math.floor(yy / 100) +
    Math.floor(yy / 400) -
    32045;
  return jdn - 2440588;
}

/** Parse "YYYY-MM-DD" into its numeric parts. */
export function parseDate(date: string): { y: number; m: number; d: number } {
  return {
    y: Number(date.slice(0, 4)),
    m: Number(date.slice(5, 7)),
    d: Number(date.slice(8, 10)),
  };
}

export const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "14" -> "2 PM", "0" -> "12 AM", "23" -> "11 PM". */
export function hourLabel(h: number): string {
  const period = h < 12 ? "AM" : "PM";
  const base = h % 12 === 0 ? 12 : h % 12;
  return `${base} ${period}`;
}
