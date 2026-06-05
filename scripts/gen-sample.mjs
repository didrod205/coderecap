// Generates examples/sample.gitlog.txt — a deterministic, fictional repo history
// in the exact format coderecap reads from `git log`. It is *sample input*: the
// recap you get from it is computed for real, nothing is hardcoded.
//
//   node scripts/gen-sample.mjs > examples/sample.gitlog.txt
//
// Re-run any time; the seeded PRNG makes it reproducible.

const RS = "\x1e";
const US = "\x1f";

// mulberry32 — tiny deterministic PRNG.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20250601);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randint = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const pad = (n) => String(n).padStart(2, "0");

// Build the list of calendar days for 2025.
const allDays = [];
for (let m = 1; m <= 12; m++) {
  for (let d = 1; d <= DAYS_IN_MONTH[m - 1]; d++) allDays.push([m, d]);
}

// Choose active days: ~55% of days, PLUS a guaranteed 24-day streak in March.
const active = new Set();
for (const [m, d] of allDays) {
  if (rand() < 0.5) active.add(`${m}-${d}`);
}
for (let d = 3; d <= 26; d++) active.add(`3-${d}`); // the marathon streak

const FILES = [
  ["src/engine.ts", 9],
  ["src/parser.ts", 7],
  ["src/render.ts", 6],
  ["src/cli.ts", 5],
  ["src/utils.ts", 4],
  ["tests/engine.test.ts", 4],
  ["README.md", 3],
  ["package.json", 2],
  ["src/config.ts", 3],
  ["docs/guide.md", 2],
];
const weightedFiles = FILES.flatMap(([f, w]) => Array(w).fill(f));

const FIX = ["fix crash when input is empty", "fix off-by-one in tokenizer", "fix race in cache layer", "fix flaky test", "fix typo in error message", "bugfix: handle null author", "fix memory leak in watcher"];
const FEAT = ["add streaming parser", "support nested configs", "add --watch flag", "implement retry backoff", "add dark theme", "expose plugin API", "add JSON output"];
const REFACTOR = ["refactor engine internals", "extract render module", "simplify config merge", "tidy up types", "rename Scanner to Engine"];
const WIP = ["wip", "tmp", "asdf", "wip: refactor", "more stuff", "checkpoint", "oops", "revert that"];
const DOCS = ["update README", "document the API", "add usage examples", "fix docs links"];

function message() {
  const r = rand();
  if (r < 0.3) return pick(FIX);
  if (r < 0.42) return pick(WIP);
  if (r < 0.68) return pick(FEAT);
  if (r < 0.84) return pick(REFACTOR);
  return pick(DOCS);
}

// Night-owl hour distribution.
function hour() {
  const r = rand();
  if (r < 0.62) return pick([22, 23, 0, 1, 2]);
  if (r < 0.8) return pick([20, 21, 3]);
  return randint(9, 19);
}

let counter = 0;
const out = [];
for (const [m, d] of allDays) {
  if (!active.has(`${m}-${d}`)) continue;
  const commitsToday = randint(1, 5);
  for (let i = 0; i < commitsToday; i++) {
    const h = hour();
    const iso = `2025-${pad(m)}-${pad(d)}T${pad(h)}:${pad(randint(0, 59))}:${pad(randint(0, 59))}+09:00`;
    const hash = (0xc0de0000 + counter++).toString(16).padStart(8, "0").repeat(5).slice(0, 40);
    const subject = message();

    // 1–4 files with random churn.
    const n = randint(1, 4);
    const seen = new Set();
    const numstat = [];
    for (let f = 0; f < n; f++) {
      const path = pick(weightedFiles);
      if (seen.has(path)) continue;
      seen.add(path);
      const big = rand() < 0.08;
      const add = big ? randint(150, 600) : randint(1, 40);
      const del = big ? randint(20, 200) : randint(0, 25);
      numstat.push(`${add}\t${del}\t${path}`);
    }
    out.push(`${RS}${hash}${US}Jane Doe${US}jane@example.com${US}${iso}${US}${subject}\n${numstat.join("\n")}`);
  }
}

// git log prints newest first.
process.stdout.write(out.reverse().join("\n") + "\n");
