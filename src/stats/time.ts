import type { Commit, TimeStats } from "../types.js";

const NIGHT_HOURS = [22, 23, 0, 1, 2, 3, 4];
const EARLY_HOURS = [5, 6, 7, 8];

/** Index of the largest value; ties resolve to the lowest index (deterministic). */
function argmax(arr: number[]): number {
  let best = 0;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i]! > arr[best]!) best = i;
  }
  return best;
}

export function computeTimeStats(commits: Commit[]): TimeStats {
  const byHour = new Array<number>(24).fill(0);
  const byWeekday = new Array<number>(7).fill(0);

  for (const c of commits) {
    byHour[c.hour]= (byHour[c.hour] ?? 0) + 1;
    byWeekday[c.weekday] = (byWeekday[c.weekday] ?? 0) + 1;
  }

  const n = commits.length || 1;
  const sum = (hours: number[]) => hours.reduce((s, h) => s + (byHour[h] ?? 0), 0);
  const night = sum(NIGHT_HOURS);
  const early = sum(EARLY_HOURS);
  const weekend = (byWeekday[0] ?? 0) + (byWeekday[6] ?? 0);

  return {
    byHour,
    byWeekday,
    peakHour: argmax(byHour),
    peakWeekday: argmax(byWeekday),
    nightOwlPct: (night / n) * 100,
    earlyBirdPct: (early / n) * 100,
    weekendPct: (weekend / n) * 100,
  };
}
