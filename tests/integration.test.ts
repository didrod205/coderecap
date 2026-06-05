import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parseGitLog } from "../src/parse.js";
import { analyze, type AnalyzeContext } from "../src/analyze.js";
import { DEFAULT_CONFIG } from "../src/config.js";

// End-to-end over the committed sample fixture: parse → analyze → assert the
// exact, deterministic recap. If the pipeline drifts, these numbers move.
const raw = readFileSync(new URL("../examples/sample.gitlog.txt", import.meta.url), "utf8");

const ctx: AnalyzeContext = {
  now: { y: 2026, m: 6, d: 5 },
  repo: "nebula",
  period: { label: "2025", since: "2025-01-01", until: "2025-12-31" },
  authorKeys: [],
  authorLabel: "everyone",
};

describe("integration: sample fixture", () => {
  const report = analyze(parseGitLog(raw), DEFAULT_CONFIG, ctx);

  it("computes the headline totals", () => {
    expect(report.totals.commits).toBe(600);
    expect(report.totals.insertions).toBe(65285);
    expect(report.totals.deletions).toBe(26671);
    expect(report.totals.filesTouched).toBe(10);
    expect(report.totals.busiestDay).toEqual({ date: "2025-01-01", commits: 5 });
  });

  it("identifies the night-owl persona", () => {
    expect(report.persona.id).toBe("night-owl");
    expect(Math.round(report.time.nightOwlPct)).toBe(68);
    expect(report.time.peakHour).toBe(23);
    expect(report.time.peakWeekday).toBe(3); // Wednesday
  });

  it("finds the longest streak", () => {
    expect(report.streaks.longest).toBe(29);
    expect(report.streaks.longestStart).toBe("2025-03-02");
    expect(report.streaks.activeDays).toBe(204);
  });

  it("ranks files and message vocabulary", () => {
    expect(report.files.topFiles[0]).toEqual({ path: "src/engine.ts", commits: 252, churn: 16679 });
    expect(report.messages.topWords[0]).toEqual({ word: "fix", count: 175 });
    expect(report.messages.fixPct).toBeCloseTo(32.5, 1);
  });
});
