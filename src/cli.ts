#!/usr/bin/env node
import { cac } from "cac";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import type { Config, Period, YMD } from "./types.js";
import { parseGitLog } from "./parse.js";
import { analyze, type AnalyzeContext } from "./analyze.js";
import { loadConfig } from "./load-config.js";
import { isValidTheme, DEFAULT_CONFIG } from "./config.js";
import { isGitRepo, readGitLog, repoName, gitUserEmail, gitUserName } from "./git.js";
import { renderCard } from "./card.js";
import { toJSON } from "./report/json.js";
import { toMarkdown } from "./report/markdown.js";

const VERSION = "0.1.0";

interface ScanFlags {
  year?: number;
  since?: string;
  until?: string;
  all?: boolean;
  author?: string | string[];
  allAuthors?: boolean;
  identify?: string;
  config?: string;
  theme?: string;
  top?: number;
  stdin?: boolean;
  repo?: string;
  json?: boolean | string;
  md?: boolean | string;
  svg?: boolean | string;
  out?: string;
  quiet?: boolean;
  color?: boolean;
}

function fail(message: string): never {
  process.stderr.write(`\ncoderecap: ${message}\n\n`);
  process.exit(2);
}

function todayYMD(): YMD {
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
}

function toArray(v: string | string[] | undefined): string[] {
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function resolvePeriod(flags: ScanFlags, now: YMD): Period {
  if (flags.all) return { label: "all time" };
  if (flags.since || flags.until) {
    if (flags.since && !ISO_DATE.test(flags.since)) fail(`--since must be YYYY-MM-DD (got "${flags.since}")`);
    if (flags.until && !ISO_DATE.test(flags.until)) fail(`--until must be YYYY-MM-DD (got "${flags.until}")`);
    const since = flags.since;
    const until = flags.until;
    const label = `${since ?? "the beginning"} → ${until ?? "now"}`;
    return { label, since, until };
  }
  const year = flags.year ?? now.y;
  if (!Number.isInteger(year) || year < 1970 || year > 9999) fail(`--year must be a 4-digit year (got "${flags.year}")`);
  return { label: String(year), since: `${year}-01-01`, until: `${year}-12-31` };
}

/** A coarse `git log --since` lower bound (with a few days of slack for tz/rebase skew). */
function coarseSince(period: Period): string | undefined {
  if (!period.since) return undefined;
  const y = Number(period.since.slice(0, 4));
  return `${y - 1}-12-25`;
}

interface AuthorScope {
  keys: string[];
  label: string;
}

function resolveAuthors(flags: ScanFlags, config: Config, cwd: string, useGit: boolean): AuthorScope {
  if (flags.allAuthors) return { keys: [], label: "everyone" };

  const fromFlags = toArray(flags.author).map((a) => a.toLowerCase());
  const configured = config.authors.map((a) => a.toLowerCase());
  const explicit = fromFlags.length > 0 ? fromFlags : configured;

  if (explicit.length > 0) {
    const label = explicit.length === 1 ? explicit[0]! : `${explicit[0]} +${explicit.length - 1} more`;
    return { keys: explicit, label };
  }

  // Default: scope to the local git identity, if we can find one.
  if (useGit) {
    const me = config.identifyBy === "name" ? gitUserName(cwd) : gitUserEmail(cwd);
    if (me) return { keys: [me.toLowerCase()], label: `you (${me})` };
  }
  return { keys: [], label: "everyone" };
}

async function runRecap(pathArg: string | undefined, flags: ScanFlags, mode: "scan" | "report"): Promise<void> {
  const cwd = resolve(pathArg ?? ".");
  const useGit = !flags.stdin;

  if (useGit && !existsSync(cwd)) fail(`Path does not exist: ${cwd}`);

  let loaded;
  try {
    loaded = loadConfig(cwd, flags.config);
  } catch (err) {
    fail((err as Error).message);
  }
  const config: Config = { ...loaded.config };

  // Flag overrides.
  if (flags.theme) {
    if (!isValidTheme(flags.theme)) fail(`Unknown theme "${flags.theme}". Try: tokyonight, dark, light, candy`);
    config.theme = flags.theme;
  }
  if (flags.top !== undefined) config.top = Math.max(1, Math.min(50, Math.floor(flags.top)));
  if (flags.identify === "email" || flags.identify === "name") config.identifyBy = flags.identify;

  const now = todayYMD();
  const period = resolvePeriod(flags, now);
  const authors = resolveAuthors(flags, config, cwd, useGit);

  // Acquire the raw git log.
  let raw: string;
  let repo: string;
  if (flags.stdin) {
    try {
      raw = readFileSync(0, "utf8");
    } catch {
      fail("Could not read git log from stdin.");
    }
    repo = flags.repo ?? "repository";
  } else {
    if (!isGitRepo(cwd)) fail(`Not a git repository: ${cwd}\nRun coderecap inside a repo, or pipe \`git log\` with --stdin.`);
    try {
      raw = readGitLog(cwd, coarseSince(period));
    } catch (err) {
      fail((err as Error).message);
    }
    repo = flags.repo ?? repoName(cwd);
  }

  const commits = parseGitLog(raw);
  const ctx: AnalyzeContext = { now, repo, period, authorKeys: authors.keys, authorLabel: authors.label };
  const report = analyze(commits, config, ctx);

  if (report.totals.commits === 0) {
    const hint = flags.all ? "" : "  Try --all, or --year <year>, or --all-authors.";
    process.stderr.write(`\ncoderecap: no commits for ${authors.label} in ${period.label}.${hint}\n\n`);
    process.exit(0);
  }

  // Render.
  if (mode === "scan" && !flags.quiet) {
    if (flags.color === false) process.env["NO_COLOR"] = "1";
    const { renderConsole } = await import("./report/console.js");
    process.stdout.write(renderConsole(report) + "\n");
  }

  // Decide which artifacts to write.
  const wantExplicit = flags.json !== undefined || flags.md !== undefined || flags.svg !== undefined;
  const writeAll = mode === "report" && !wantExplicit;
  const outDir = resolve(cwd, flags.out ?? ".");
  const written: string[] = [];

  const target = (flag: boolean | string | undefined, fallback: string): string | null => {
    if (flag === undefined) return null;
    return typeof flag === "string" ? resolve(cwd, flag) : join(outDir, fallback);
  };

  const jsonPath = writeAll ? join(outDir, "coderecap.json") : target(flags.json, "coderecap.json");
  const mdPath = writeAll ? join(outDir, "coderecap.md") : target(flags.md, "coderecap.md");
  const svgPath = writeAll ? join(outDir, "coderecap.svg") : target(flags.svg, "coderecap.svg");

  if (jsonPath || mdPath || svgPath) {
    if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
  }
  if (svgPath) {
    writeFileSync(svgPath, renderCard(report, config.theme), "utf8");
    written.push(svgPath);
  }
  if (mdPath) {
    writeFileSync(mdPath, toMarkdown(report), "utf8");
    written.push(mdPath);
  }
  if (jsonPath) {
    writeFileSync(jsonPath, toJSON(report) + "\n", "utf8");
    written.push(jsonPath);
  }

  if (written.length > 0 && !flags.quiet) {
    process.stdout.write(`\n  Wrote:\n${written.map((w) => `    ${w}`).join("\n")}\n`);
    if (svgPath) process.stdout.write(`\n  Open the .svg in a browser and screenshot it to share your card.\n\n`);
  }
}

function addScanOptions(cmd: ReturnType<typeof cli.command>) {
  return cmd
    .option("--year <year>", "Recap a specific calendar year (default: this year)")
    .option("--since <date>", "Start date, YYYY-MM-DD")
    .option("--until <date>", "End date, YYYY-MM-DD")
    .option("--all", "Recap the entire history (all time)")
    .option("--author <author>", "Only commits from this author (repeatable)")
    .option("--all-authors", "Include every author, not just you")
    .option("--identify <mode>", "Match authors by 'email' (default) or 'name'")
    .option("--theme <theme>", "Card theme: tokyonight | dark | light | candy")
    .option("--top <n>", "How many top files/words to show", { default: undefined })
    .option("--config <file>", "Path to a coderecap config file")
    .option("--stdin", "Read `git log` output from stdin instead of running git")
    .option("--repo <name>", "Repo name to display (useful with --stdin)")
    .option("--json [file]", "Also write a JSON report")
    .option("--md [file]", "Also write a Markdown report")
    .option("--svg [file]", "Also write the SVG card")
    .option("--quiet", "Suppress the terminal card")
    .option("--no-color", "Disable colored terminal output");
}

const cli = cac("coderecap");

addScanOptions(cli.command("[path]", "Show your git recap in the terminal (default)")).action(
  (path: string | undefined, flags: ScanFlags) => runRecap(path, flags, "scan"),
);

addScanOptions(cli.command("scan [path]", "Show your git recap in the terminal")).action(
  (path: string | undefined, flags: ScanFlags) => runRecap(path, flags, "scan"),
);

addScanOptions(cli.command("report [path]", "Write shareable recap files (svg + md + json)"))
  .option("--out <dir>", "Output directory (default: current dir)")
  .action((path: string | undefined, flags: ScanFlags) => runRecap(path, flags, "report"));

cli.command("init", "Write a coderecap.config.json in the current directory").action(() => {
  const file = resolve(".", "coderecap.config.json");
  if (existsSync(file)) fail(`${file} already exists.`);
  const seed: Config = {
    ...DEFAULT_CONFIG,
    authors: [gitUserEmail(".") ?? "you@example.com"],
  };
  writeFileSync(file, JSON.stringify(seed, null, 2) + "\n", "utf8");
  process.stdout.write(`\n  Wrote ${file}\n  Edit "authors" to control whose commits are counted.\n\n`);
});

cli.help();
cli.version(VERSION);

try {
  cli.parse();
} catch (err) {
  fail((err as Error).message);
}
