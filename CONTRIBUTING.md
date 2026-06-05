# Contributing to coderecap

Thanks for your interest! The most welcome contributions are a **new persona** or a
**new stat** — both are small, pure, and data-driven.

## Getting started

```bash
git clone https://github.com/didrod205/coderecap.git
cd coderecap
npm install
npm test            # vitest
npm run typecheck   # tsc --noEmit
npm run build       # tsup → dist/
npm run example     # recap the bundled sample fixture
```

## Project layout

```
src/
  parse.ts          # git log → structured commits (author-local time, renames, binary)
  date.ts           # timezone-free calendar math (no Date object)
  stats/
    time.ts         # hour / weekday rhythm, night-owl / early-bird / weekend share
    streaks.ts      # longest + current consecutive-day streaks
    files.ts        # most-touched files & directories, churn, exclusions
    messages.ts     # commit-message vocabulary, fix/wip detection
    persona.ts      # the ten personas + deterministic selection rules
  analyze.ts        # pure orchestrator: commits + config + context → WrappedReport
  card.ts           # the shareable SVG
  report/           # console (picocolors) / json / markdown renderers
  config.ts         # pure defaults / parse / merge     load-config.ts # fs loading
  git.ts            # the only place that shells out to `git`
  cli.ts            # cac CLI
tests/              # vitest specs, incl. an end-to-end run over examples/
examples/           # the seeded sample fixture + generated card / md / json
scripts/            # gen-sample.mjs (regenerates the fixture)
```

## Adding a persona

Add an entry to `PERSONAS` in `src/stats/persona.ts` (stable `id`, title, emoji,
one-line blurb), then a rule in `derivePersona` in **priority order** — first match
wins. Add a test in `tests/persona.test.ts` that triggers it.

## Quality bar

- [ ] **Deterministic.** Same commits → same recap. No `Date.now()` / `Math.random()`
      in `src/` (inject `now`; the CLI is the only place that reads the clock).
- [ ] **No network, no telemetry.** The core must stay offline and dependency-free.
- [ ] The end-to-end fixture test stays green (regenerate with
      `node scripts/gen-sample.mjs > examples/sample.gitlog.txt` only when intended).
- [ ] `npm run typecheck && npm test && npm run build` all pass.
- [ ] The pure core imports no `node:*` — keep it browser-safe.
