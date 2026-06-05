import { describe, it, expect } from "vitest";
import { computeTimeStats } from "../src/stats/time.js";
import { computeStreakStats } from "../src/stats/streaks.js";
import { computeFileStats, isExcluded } from "../src/stats/files.js";
import { computeMessageStats } from "../src/stats/messages.js";
import { mkCommit, mkFile } from "./helpers.js";

describe("computeTimeStats", () => {
  const commits = [
    mkCommit("2025-01-04T23:00:00Z"), // Sat, night
    mkCommit("2025-01-04T23:30:00Z"), // Sat, night
    mkCommit("2025-01-05T01:00:00Z"), // Sun, night
    mkCommit("2025-01-06T07:00:00Z"), // Mon, early
    mkCommit("2025-01-06T14:00:00Z"), // Mon, afternoon
  ];
  const t = computeTimeStats(commits);

  it("buckets by hour and weekday", () => {
    expect(t.byHour[23]).toBe(2);
    expect(t.byHour[1]).toBe(1);
    expect(t.peakHour).toBe(23);
  });
  it("computes night-owl / early-bird / weekend percentages", () => {
    expect(Math.round(t.nightOwlPct)).toBe(60); // 3 of 5
    expect(Math.round(t.earlyBirdPct)).toBe(20); // 1 of 5
    expect(Math.round(t.weekendPct)).toBe(60); // 3 of 5 on Sat/Sun
  });
  it("handles an empty commit list without dividing by zero", () => {
    const e = computeTimeStats([]);
    expect(e.nightOwlPct).toBe(0);
    expect(e.peakHour).toBe(0);
  });
});

describe("computeStreakStats", () => {
  const now = { y: 2025, m: 6, d: 1 };

  it("finds the longest consecutive run", () => {
    const c = [
      mkCommit("2025-03-01T10:00:00Z"),
      mkCommit("2025-03-02T10:00:00Z"),
      mkCommit("2025-03-03T10:00:00Z"),
      mkCommit("2025-03-03T12:00:00Z"), // same day, no double count
      mkCommit("2025-03-10T10:00:00Z"), // gap resets
    ];
    const s = computeStreakStats(c, now);
    expect(s.longest).toBe(3);
    expect(s.longestStart).toBe("2025-03-01");
    expect(s.longestEnd).toBe("2025-03-03");
    expect(s.activeDays).toBe(4);
  });

  it("reports a live current streak ending today", () => {
    const c = [mkCommit("2025-05-30T10:00:00Z"), mkCommit("2025-05-31T10:00:00Z"), mkCommit("2025-06-01T10:00:00Z")];
    expect(computeStreakStats(c, { y: 2025, m: 6, d: 1 }).current).toBe(3);
  });

  it("treats a streak ending yesterday as still current", () => {
    const c = [mkCommit("2025-05-31T10:00:00Z")];
    expect(computeStreakStats(c, { y: 2025, m: 6, d: 1 }).current).toBe(1);
  });

  it("reports no current streak when the last commit is stale", () => {
    const c = [mkCommit("2025-01-01T10:00:00Z")];
    expect(computeStreakStats(c, { y: 2025, m: 6, d: 1 }).current).toBe(0);
  });

  it("handles no commits", () => {
    const s = computeStreakStats([], now);
    expect(s).toEqual({ longest: 0, current: 0, activeDays: 0 });
  });
});

describe("computeFileStats", () => {
  it("ranks files by commit count, sums churn, and excludes noise", () => {
    const commits = [
      mkCommit("2025-01-01T10:00:00Z", { files: [mkFile("src/a.ts", 10, 2), mkFile("package-lock.json", 999, 5)] }),
      mkCommit("2025-01-02T10:00:00Z", { files: [mkFile("src/a.ts", 1, 1), mkFile("src/b.ts", 4, 0)] }),
    ];
    const f = computeFileStats(commits, ["package-lock.json"], 5);
    expect(f.totalFilesTouched).toBe(2); // lockfile excluded
    expect(f.topFiles[0]).toEqual({ path: "src/a.ts", commits: 2, churn: 14 });
    expect(f.topFiles[1]!.path).toBe("src/b.ts");
    expect(f.topDirs[0]).toEqual({ path: "src", commits: 2 });
  });

  it("counts binary files but adds no churn", () => {
    const commits = [mkCommit("2025-01-01T10:00:00Z", { files: [mkFile("logo.png", -1, -1)] })];
    const f = computeFileStats(commits, [], 5);
    expect(f.topFiles[0]).toEqual({ path: "logo.png", commits: 1, churn: 0 });
  });
});

describe("isExcluded", () => {
  it("matches by substring or prefix", () => {
    expect(isExcluded("dist/index.js", ["dist/"])).toBe(true);
    expect(isExcluded("src/app.min.js", [".min."])).toBe(true);
    expect(isExcluded("src/app.ts", ["dist/", ".min."])).toBe(false);
  });
});

describe("computeMessageStats", () => {
  const commits = [
    mkCommit("2025-01-01T10:00:00Z", { subject: "fix crash on empty input" }),
    mkCommit("2025-01-01T10:00:00Z", { subject: "fix typo" }),
    mkCommit("2025-01-01T10:00:00Z", { subject: "wip" }),
    mkCommit("2025-01-01T10:00:00Z", { subject: "add streaming parser" }),
  ];
  const m = computeMessageStats(commits, 5);

  it("detects fix and wip percentages", () => {
    expect(m.fixPct).toBe(50); // 2 of 4
    expect(m.wipPct).toBe(25); // 1 of 4
  });
  it("counts top words excluding stopwords", () => {
    const fix = m.topWords.find((w) => w.word === "fix");
    expect(fix!.count).toBe(2);
    expect(m.topWords.some((w) => w.word === "on")).toBe(false); // stopword
  });
  it("tracks the longest and shortest subjects", () => {
    expect(m.shortestSubject).toBe("wip");
    expect(m.longestSubject).toBe("fix crash on empty input");
  });
});
