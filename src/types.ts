// Core data model for coderecap. These types are pure and browser-safe.

/** A single file touched by a commit (from `git log --numstat`). */
export interface FileChange {
  path: string;
  /** Lines added, or -1 for a binary file. */
  insertions: number;
  /** Lines removed, or -1 for a binary file. */
  deletions: number;
  binary: boolean;
}

/** One parsed commit, with the author's *local* time pre-extracted. */
export interface Commit {
  hash: string;
  authorName: string;
  authorEmail: string;
  /** Strict ISO-8601 author date, e.g. "2025-06-05T14:33:21+09:00". */
  iso: string;
  /** Author-local calendar date "YYYY-MM-DD". */
  date: string;
  /** Author-local hour, 0-23. */
  hour: number;
  /** Author-local weekday, 0=Sunday … 6=Saturday. */
  weekday: number;
  /** Commit subject (first line of the message). */
  subject: string;
  /** Total non-binary lines added in this commit. */
  insertions: number;
  /** Total non-binary lines removed in this commit. */
  deletions: number;
  files: FileChange[];
}

/** A fun, shareable identity derived from the commit patterns. */
export interface Persona {
  id: string;
  title: string;
  emoji: string;
  blurb: string;
}

export interface TimeStats {
  /** Commit counts indexed by hour, length 24. */
  byHour: number[];
  /** Commit counts indexed by weekday (0=Sun), length 7. */
  byWeekday: number[];
  peakHour: number;
  peakWeekday: number;
  /** Percent of commits between 22:00 and 04:59. */
  nightOwlPct: number;
  /** Percent of commits between 05:00 and 08:59. */
  earlyBirdPct: number;
  /** Percent of commits on Saturday or Sunday. */
  weekendPct: number;
}

export interface StreakStats {
  /** Longest run of consecutive calendar days with at least one commit. */
  longest: number;
  longestStart?: string;
  longestEnd?: string;
  /** Consecutive days with commits ending today (or yesterday). */
  current: number;
  /** Distinct calendar days with at least one commit. */
  activeDays: number;
}

export interface FileStat {
  path: string;
  commits: number;
  churn: number;
}

export interface DirStat {
  path: string;
  commits: number;
}

export interface FileStats {
  topFiles: FileStat[];
  topDirs: DirStat[];
  totalFilesTouched: number;
}

export interface WordCount {
  word: string;
  count: number;
}

export interface MessageStats {
  topWords: WordCount[];
  /** Mean subject length in characters. */
  avgLength: number;
  /** Percent of subjects that look like throwaway "wip"/"tmp" messages. */
  wipPct: number;
  /** Percent of subjects that start with "fix"/"bug". */
  fixPct: number;
  longestSubject: string;
  shortestSubject: string;
}

export interface BusiestDay {
  date: string;
  commits: number;
}

export interface AuthorInfo {
  /** Display label, e.g. "you (jane@example.com)" or "everyone". */
  label: string;
  /** Email/name keys this report was filtered to (empty = everyone). */
  keys: string[];
}

export interface Period {
  /** Human label, e.g. "2025", "all time", or "2024-06-01 → 2025-05-31". */
  label: string;
  since?: string;
  until?: string;
}

export interface Totals {
  commits: number;
  insertions: number;
  deletions: number;
  filesTouched: number;
  busiestDay: BusiestDay | null;
}

/** The full, render-ready recap. Every renderer consumes this. */
export interface WrappedReport {
  repo: string;
  period: Period;
  author: AuthorInfo;
  totals: Totals;
  time: TimeStats;
  streaks: StreakStats;
  files: FileStats;
  messages: MessageStats;
  persona: Persona;
}

export type Theme = "tokyonight" | "dark" | "light" | "candy";

export interface Config {
  /** Author email(s) or name(s) to include. Empty = resolved at the CLI (your git user, else everyone). */
  authors: string[];
  /** Match `authors` against the commit email or the commit name. */
  identifyBy: "email" | "name";
  /** Path fragments to exclude from *file* stats (lockfiles, build output, vendored code). */
  excludePaths: string[];
  /** SVG card theme. */
  theme: Theme;
  /** How many top files / words / dirs to keep. */
  top: number;
}

/** A simple calendar day, used to inject "now" deterministically. */
export interface YMD {
  y: number;
  m: number;
  d: number;
}
