import type { Commit, FileChange } from "./types.js";
import { dayOfWeek } from "./date.js";

// We drive `git log` with a machine-readable format separated by ASCII control
// bytes that never appear in real commit content:
//   RS (0x1e) starts each commit record
//   US (0x1f) separates the header fields
// Then `--numstat` appends one "added\tdeleted\tpath" line per file.
const RS = "\x1e";
const US = "\x1f";

/** The pretty-format string passed to `git log` (paired with --numstat). */
export const GIT_PRETTY_FORMAT = `${RS}%H${US}%an${US}%ae${US}%aI${US}%s`;

/** The full `git log` argument list coderecap expects (without path/range). */
export const GIT_LOG_ARGS = [
  "log",
  "--no-merges",
  "--numstat",
  "--date=iso-strict",
  `--pretty=format:${GIT_PRETTY_FORMAT}`,
];

/**
 * A numstat path can encode a rename:
 *   "src/old.ts => src/new.ts"
 *   "src/{old => new}/file.ts"
 *   "{old => new}"
 * Collapse it to the *new* path so file stats don't fragment across renames.
 */
export function normalizeRenamePath(raw: string): string {
  let p = raw.trim();
  const brace = p.match(/\{(.*?) => (.*?)\}/);
  if (brace) {
    p = p.replace(/\{.*? => (.*?)\}/, "$1");
  } else if (p.includes(" => ")) {
    p = p.slice(p.indexOf(" => ") + 4);
  }
  return p.replace(/\/{2,}/g, "/").trim();
}

function parseNumstatLine(line: string): FileChange | null {
  // tab-separated: added \t deleted \t path  (added/deleted are "-" for binary)
  const firstTab = line.indexOf("\t");
  if (firstTab === -1) return null;
  const secondTab = line.indexOf("\t", firstTab + 1);
  if (secondTab === -1) return null;
  const addRaw = line.slice(0, firstTab);
  const delRaw = line.slice(firstTab + 1, secondTab);
  const path = normalizeRenamePath(line.slice(secondTab + 1));
  if (!path) return null;
  const binary = addRaw === "-" || delRaw === "-";
  return {
    path,
    insertions: binary ? -1 : Number(addRaw) || 0,
    deletions: binary ? -1 : Number(delRaw) || 0,
    binary,
  };
}

/**
 * Parse the raw output of `git log` (produced with {@link GIT_LOG_ARGS}) into
 * structured commits. Pure and browser-safe: hand it a string from anywhere.
 */
export function parseGitLog(raw: string): Commit[] {
  const commits: Commit[] = [];
  const records = raw.split(RS);

  for (const record of records) {
    if (!record.trim()) continue;

    const newline = record.indexOf("\n");
    const header = newline === -1 ? record : record.slice(0, newline);
    const body = newline === -1 ? "" : record.slice(newline + 1);

    const fields = header.split(US);
    if (fields.length < 5) continue;
    const hash = fields[0]!.trim();
    const authorName = fields[1] ?? "";
    const authorEmail = (fields[2] ?? "").toLowerCase();
    const iso = (fields[3] ?? "").trim();
    // A subject could (rarely) contain US if it was crafted to; rejoin the tail.
    const subject = fields.slice(4).join(US);

    if (!hash || iso.length < 10) continue;

    const date = iso.slice(0, 10);
    const hour = clampHour(Number(iso.slice(11, 13)));
    const y = Number(date.slice(0, 4));
    const m = Number(date.slice(5, 7));
    const d = Number(date.slice(8, 10));
    if (!y || !m || !d) continue;
    const weekday = dayOfWeek(y, m, d);

    const files: FileChange[] = [];
    let insertions = 0;
    let deletions = 0;
    for (const line of body.split("\n")) {
      if (!line.trim()) continue;
      const fc = parseNumstatLine(line);
      if (!fc) continue;
      files.push(fc);
      if (!fc.binary) {
        insertions += fc.insertions;
        deletions += fc.deletions;
      }
    }

    commits.push({
      hash,
      authorName,
      authorEmail,
      iso,
      date,
      hour,
      weekday,
      subject,
      insertions,
      deletions,
      files,
    });
  }

  return commits;
}

function clampHour(h: number): number {
  if (!Number.isFinite(h) || h < 0) return 0;
  if (h > 23) return 23;
  return Math.floor(h);
}
