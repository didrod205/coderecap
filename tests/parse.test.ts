import { describe, it, expect } from "vitest";
import { parseGitLog, normalizeRenamePath } from "../src/parse.js";
import { rawRecord } from "./helpers.js";

describe("parseGitLog", () => {
  it("parses a commit with author-local time, files, and churn", () => {
    const raw = rawRecord("abc123", "Jane Doe", "Jane@Example.com", "2025-06-05T23:14:07+09:00", "add streaming parser", [
      "12\t3\tsrc/engine.ts",
      "40\t0\tREADME.md",
    ]);
    const [c] = parseGitLog(raw);
    expect(c).toBeDefined();
    expect(c!.hash).toBe("abc123");
    expect(c!.authorName).toBe("Jane Doe");
    expect(c!.authorEmail).toBe("jane@example.com"); // lowercased
    expect(c!.date).toBe("2025-06-05");
    expect(c!.hour).toBe(23);
    expect(c!.weekday).toBe(4); // Thursday
    expect(c!.subject).toBe("add streaming parser");
    expect(c!.insertions).toBe(52);
    expect(c!.deletions).toBe(3);
    expect(c!.files).toHaveLength(2);
  });

  it("marks binary files and excludes them from line counts", () => {
    const raw = rawRecord("b1", "A", "a@x.com", "2025-01-02T10:00:00Z", "add logo", [
      "-\t-\tassets/logo.png",
      "5\t1\tsrc/index.ts",
    ]);
    const [c] = parseGitLog(raw);
    const bin = c!.files.find((f) => f.path === "assets/logo.png")!;
    expect(bin.binary).toBe(true);
    expect(bin.insertions).toBe(-1);
    expect(c!.insertions).toBe(5); // binary not counted
    expect(c!.deletions).toBe(1);
  });

  it("normalizes renamed paths to the new name", () => {
    expect(normalizeRenamePath("src/old.ts => src/new.ts")).toBe("src/new.ts");
    expect(normalizeRenamePath("src/{old => new}/file.ts")).toBe("src/new/file.ts");
    expect(normalizeRenamePath("{a => b}")).toBe("b");
    expect(normalizeRenamePath("unchanged.ts")).toBe("unchanged.ts");
  });

  it("parses multiple commits and preserves order", () => {
    const raw =
      rawRecord("h1", "A", "a@x.com", "2025-03-01T01:00:00Z", "first", ["1\t0\ta.ts"]) +
      "\n" +
      rawRecord("h2", "A", "a@x.com", "2025-03-02T02:00:00Z", "second", ["2\t1\tb.ts"]);
    const out = parseGitLog(raw);
    expect(out.map((c) => c.hash)).toEqual(["h1", "h2"]);
  });

  it("ignores empty input and malformed records", () => {
    expect(parseGitLog("")).toEqual([]);
    expect(parseGitLog("   \n  ")).toEqual([]);
    // missing required fields → skipped
    expect(parseGitLog("\x1ejusthash")).toEqual([]);
  });

  it("handles a commit with no file changes", () => {
    const raw = rawRecord("h", "A", "a@x.com", "2025-05-05T12:00:00Z", "empty commit");
    const [c] = parseGitLog(raw);
    expect(c!.files).toEqual([]);
    expect(c!.insertions).toBe(0);
  });
});
