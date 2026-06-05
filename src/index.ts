// Public, browser-safe API. Everything re-exported here is pure (no node:* imports),
// so a web playground can `import { parseGitLog, analyze, renderCard } from "coderecap"`.
// Node-only pieces (git.ts, load-config.ts, the CLI) are intentionally NOT exported.

export type {
  Commit,
  FileChange,
  Persona,
  TimeStats,
  StreakStats,
  FileStat,
  DirStat,
  FileStats,
  WordCount,
  MessageStats,
  BusiestDay,
  AuthorInfo,
  Period,
  Totals,
  WrappedReport,
  Theme,
  Config,
  YMD,
} from "./types.js";

export { parseGitLog, normalizeRenamePath, GIT_LOG_ARGS, GIT_PRETTY_FORMAT } from "./parse.js";
export { analyze } from "./analyze.js";
export type { AnalyzeContext } from "./analyze.js";

export { computeTimeStats } from "./stats/time.js";
export { computeStreakStats } from "./stats/streaks.js";
export { computeFileStats, isExcluded } from "./stats/files.js";
export { computeMessageStats } from "./stats/messages.js";
export { derivePersona, PERSONAS } from "./stats/persona.js";

export { renderCard } from "./card.js";
export { toJSON } from "./report/json.js";
export { toMarkdown } from "./report/markdown.js";

export { DEFAULT_CONFIG, CONFIG_FILENAMES, parseConfig, mergeConfig, isValidTheme } from "./config.js";
export { dayOfWeek, toOrdinal, parseDate, hourLabel, WEEKDAY_NAMES, WEEKDAY_SHORT } from "./date.js";
