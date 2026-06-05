import type { Commit, Config, WrappedReport, Period, AuthorInfo, Totals, BusiestDay, YMD } from "./types.js";
import { computeTimeStats } from "./stats/time.js";
import { computeStreakStats } from "./stats/streaks.js";
import { computeFileStats } from "./stats/files.js";
import { computeMessageStats } from "./stats/messages.js";
import { derivePersona } from "./stats/persona.js";

export interface AnalyzeContext {
  now: YMD;
  repo: string;
  period: Period;
  /** Lowercased author emails or names to include. Empty = everyone. */
  authorKeys: string[];
  /** Display label for the author scope. */
  authorLabel: string;
}

function inPeriod(date: string, period: Period): boolean {
  if (period.since && date < period.since) return false;
  if (period.until && date > period.until) return false;
  return true;
}

function matchesAuthor(c: Commit, keys: string[], identifyBy: Config["identifyBy"]): boolean {
  if (keys.length === 0) return true;
  const key = identifyBy === "name" ? c.authorName.toLowerCase() : c.authorEmail.toLowerCase();
  return keys.includes(key);
}

function busiestDay(commits: Commit[]): BusiestDay | null {
  const byDay = new Map<string, number>();
  for (const c of commits) byDay.set(c.date, (byDay.get(c.date) ?? 0) + 1);
  let best: BusiestDay | null = null;
  for (const [date, count] of byDay) {
    if (!best || count > best.commits || (count === best.commits && date < best.date)) {
      best = { date, commits: count };
    }
  }
  return best;
}

/**
 * The single pure entrypoint: parsed commits + config + context → a render-ready
 * recap. Filtering by author and period happens here so the whole thing is one
 * deterministic function that's trivial to test.
 */
export function analyze(allCommits: Commit[], config: Config, ctx: AnalyzeContext): WrappedReport {
  const commits = allCommits.filter(
    (c) => matchesAuthor(c, ctx.authorKeys, config.identifyBy) && inPeriod(c.date, ctx.period),
  );

  const time = computeTimeStats(commits);
  const streaks = computeStreakStats(commits, ctx.now);
  const files = computeFileStats(commits, config.excludePaths, config.top);
  const messages = computeMessageStats(commits, config.top);

  let insertions = 0;
  let deletions = 0;
  for (const c of commits) {
    insertions += c.insertions;
    deletions += c.deletions;
  }

  const totals: Totals = {
    commits: commits.length,
    insertions,
    deletions,
    filesTouched: files.totalFilesTouched,
    busiestDay: busiestDay(commits),
  };

  const persona = derivePersona({ time, streaks, messages, totals });

  const author: AuthorInfo = { label: ctx.authorLabel, keys: ctx.authorKeys };

  return {
    repo: ctx.repo,
    period: ctx.period,
    author,
    totals,
    time,
    streaks,
    files,
    messages,
    persona,
  };
}
