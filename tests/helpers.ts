import { dayOfWeek } from "../src/date.js";
import type { Commit, FileChange } from "../src/types.js";

/** Build a Commit from an ISO string, computing date/hour/weekday like the parser. */
export function mkCommit(iso: string, over: Partial<Commit> = {}): Commit {
  const date = iso.slice(0, 10);
  const hour = Number(iso.slice(11, 13));
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  const d = Number(date.slice(8, 10));
  const files = over.files ?? [];
  // Derive line totals from the files, exactly like parseGitLog does.
  const nonBinary = files.filter((f) => !f.binary);
  const insertions = over.insertions ?? nonBinary.reduce((s, f) => s + f.insertions, 0);
  const deletions = over.deletions ?? nonBinary.reduce((s, f) => s + f.deletions, 0);
  return {
    hash: "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
    authorName: "Tester",
    authorEmail: "tester@example.com",
    iso,
    date,
    hour,
    weekday: dayOfWeek(y, m, d),
    subject: "",
    ...over,
    insertions,
    deletions,
    files,
  };
}

export function mkFile(path: string, insertions = 1, deletions = 0): FileChange {
  const binary = insertions < 0 || deletions < 0;
  return { path, insertions, deletions, binary };
}

export const RS = "\x1e";
export const US = "\x1f";

/** Compose one raw git-log record in the format coderecap reads. */
export function rawRecord(
  hash: string,
  name: string,
  email: string,
  iso: string,
  subject: string,
  numstat: string[] = [],
): string {
  const header = `${RS}${hash}${US}${name}${US}${email}${US}${iso}${US}${subject}`;
  return numstat.length ? `${header}\n${numstat.join("\n")}` : header;
}
