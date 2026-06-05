import { describe, it, expect } from "vitest";
import { analyze, type AnalyzeContext } from "../src/analyze.js";
import { DEFAULT_CONFIG } from "../src/config.js";
import { mkCommit, mkFile } from "./helpers.js";

const now = { y: 2025, m: 6, d: 1 };

function ctx(over: Partial<AnalyzeContext> = {}): AnalyzeContext {
  return {
    now,
    repo: "demo",
    period: { label: "2025", since: "2025-01-01", until: "2025-12-31" },
    authorKeys: [],
    authorLabel: "everyone",
    ...over,
  };
}

describe("analyze", () => {
  const commits = [
    mkCommit("2025-02-01T23:00:00Z", { authorEmail: "jane@x.com", subject: "fix it", files: [mkFile("a.ts", 5, 1)] }),
    mkCommit("2025-02-01T23:30:00Z", { authorEmail: "jane@x.com", subject: "wip", files: [mkFile("a.ts", 2, 0)] }),
    mkCommit("2025-02-02T10:00:00Z", { authorEmail: "bob@x.com", subject: "add thing", files: [mkFile("b.ts", 9, 3)] }),
    mkCommit("2024-12-31T10:00:00Z", { authorEmail: "jane@x.com", subject: "old", files: [mkFile("a.ts", 1, 0)] }),
  ];

  it("counts everyone within the period", () => {
    const r = analyze(commits, DEFAULT_CONFIG, ctx());
    expect(r.totals.commits).toBe(3); // 2024 commit excluded
    expect(r.totals.insertions).toBe(16);
    expect(r.totals.busiestDay).toEqual({ date: "2025-02-01", commits: 2 });
  });

  it("filters to a single author", () => {
    const r = analyze(commits, DEFAULT_CONFIG, ctx({ authorKeys: ["jane@x.com"], authorLabel: "Jane" }));
    expect(r.totals.commits).toBe(2);
    expect(r.author.label).toBe("Jane");
  });

  it("filters by name when identifyBy is name", () => {
    const named = [
      mkCommit("2025-03-01T10:00:00Z", { authorName: "Jane Doe" }),
      mkCommit("2025-03-02T10:00:00Z", { authorName: "Bob" }),
    ];
    const r = analyze(named, { ...DEFAULT_CONFIG, identifyBy: "name" }, ctx({ authorKeys: ["jane doe"] }));
    expect(r.totals.commits).toBe(1);
  });

  it("restricts to the requested date window", () => {
    const r = analyze(commits, DEFAULT_CONFIG, ctx({ period: { label: "Feb", since: "2025-02-02", until: "2025-02-28" } }));
    expect(r.totals.commits).toBe(1);
    expect(r.totals.busiestDay!.date).toBe("2025-02-02");
  });

  it("produces an empty-but-valid report when nothing matches", () => {
    const r = analyze(commits, DEFAULT_CONFIG, ctx({ authorKeys: ["nobody@x.com"] }));
    expect(r.totals.commits).toBe(0);
    expect(r.totals.busiestDay).toBeNull();
    expect(r.streaks.longest).toBe(0);
    expect(r.persona.id).toBeTruthy();
  });
});
