import type { Commit, StreakStats, YMD } from "../types.js";
import { toOrdinal, parseDate } from "../date.js";

/**
 * Longest and current run of consecutive calendar days with at least one commit.
 * `now` is injected so the "current streak" is deterministic and testable.
 */
export function computeStreakStats(commits: Commit[], now: YMD): StreakStats {
  const uniqueDays = [...new Set(commits.map((c) => c.date))].sort();
  const activeDays = uniqueDays.length;
  if (activeDays === 0) {
    return { longest: 0, current: 0, activeDays: 0 };
  }

  const ords = uniqueDays.map((ds) => {
    const { y, m, d } = parseDate(ds);
    return toOrdinal(y, m, d);
  });

  // Longest consecutive run.
  let longest = 1;
  let run = 1;
  let bestStartIdx = 0;
  let bestEndIdx = 0;
  let curStartIdx = 0;
  for (let i = 1; i < ords.length; i++) {
    if (ords[i] === ords[i - 1]! + 1) {
      run++;
    } else {
      run = 1;
      curStartIdx = i;
    }
    if (run > longest) {
      longest = run;
      bestStartIdx = curStartIdx;
      bestEndIdx = i;
    }
  }

  // Current streak: only "live" if the most recent active day is today or yesterday.
  const todayOrd = toOrdinal(now.y, now.m, now.d);
  const lastOrd = ords[ords.length - 1]!;
  let current = 0;
  if (lastOrd === todayOrd || lastOrd === todayOrd - 1) {
    current = 1;
    for (let i = ords.length - 2; i >= 0; i--) {
      if (ords[i] === ords[i + 1]! - 1) current++;
      else break;
    }
  }

  return {
    longest,
    longestStart: uniqueDays[bestStartIdx],
    longestEnd: uniqueDays[bestEndIdx],
    current,
    activeDays,
  };
}
