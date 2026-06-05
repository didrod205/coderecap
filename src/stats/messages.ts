import type { Commit, MessageStats, WordCount } from "../types.js";

// Grammar words we don't want cluttering the "top words" list. We deliberately
// KEEP dev verbs like fix/add/update/wip — seeing those ranked is the fun part.
const STOPWORDS = new Set([
  "the", "a", "an", "to", "of", "in", "for", "and", "or", "on", "with", "is", "it",
  "as", "at", "by", "be", "if", "so", "we", "do", "no", "not", "this", "that", "from",
  "into", "out", "via", "but", "are", "was", "now", "all", "can", "has", "had", "our",
  "you", "your", "its", "per", "use", "via",
]);

const WIP_RE = /\b(wip|fixup|squash|tmp|temp|asdf|oops|stuff|misc|wtf|test|testing|revert|debug|todo)\b/i;
const FIX_RE = /^\s*(fix(es|ed|ing)?|bug(fix)?|hotfix|patch)\b/i;

function tokenize(subject: string): string[] {
  return subject
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

export function computeMessageStats(commits: Commit[], top: number): MessageStats {
  const counts = new Map<string, number>();
  let totalLen = 0;
  let wip = 0;
  let fix = 0;
  let longest = "";
  let shortest: string | null = null;

  for (const c of commits) {
    const s = c.subject;
    totalLen += s.length;

    const tiny = s.trim().length <= 3;
    if (tiny || WIP_RE.test(s)) wip++;
    if (FIX_RE.test(s)) fix++;

    if (s.length > longest.length) longest = s;
    if (shortest === null || s.length < shortest.length) shortest = s;

    for (const w of tokenize(s)) {
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  }

  const n = commits.length || 1;
  const topWords: WordCount[] = [...counts.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, top);

  return {
    topWords,
    avgLength: totalLen / n,
    wipPct: (wip / n) * 100,
    fixPct: (fix / n) * 100,
    longestSubject: longest,
    shortestSubject: shortest ?? "",
  };
}
