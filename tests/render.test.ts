import { describe, it, expect } from "vitest";
import { analyze, type AnalyzeContext } from "../src/analyze.js";
import { DEFAULT_CONFIG } from "../src/config.js";
import { renderCard } from "../src/card.js";
import { toJSON } from "../src/report/json.js";
import { toMarkdown } from "../src/report/markdown.js";
import { mkCommit, mkFile } from "./helpers.js";

function buildReport(repo = "demo") {
  const commits = [
    mkCommit("2025-02-01T23:00:00Z", { subject: "fix a bug", files: [mkFile("src/engine.ts", 12, 3)] }),
    mkCommit("2025-02-02T23:30:00Z", { subject: "add feature", files: [mkFile("src/engine.ts", 4, 0), mkFile("README.md", 8, 1)] }),
  ];
  const ctx: AnalyzeContext = {
    now: { y: 2025, m: 6, d: 1 },
    repo,
    period: { label: "2025", since: "2025-01-01", until: "2025-12-31" },
    authorKeys: [],
    authorLabel: "everyone",
  };
  return analyze(commits, DEFAULT_CONFIG, ctx);
}

describe("renderCard", () => {
  const svg = renderCard(buildReport(), "tokyonight");

  it("returns a well-formed SVG", () => {
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg.trimEnd().endsWith("</svg>")).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  });

  it("embeds the headline numbers and persona", () => {
    const r = buildReport();
    expect(svg).toContain(String(r.totals.commits));
    expect(svg).toContain(r.persona.title);
    expect(svg).toContain("src/engine.ts");
  });

  it("escapes XML-unsafe characters in the repo name", () => {
    const out = renderCard(buildReport("a & b <script>"), "dark");
    expect(out).toContain("a &amp; b &lt;script&gt;");
    expect(out).not.toContain("<script>");
  });

  it("falls back to a default theme for an unknown value", () => {
    // @ts-expect-error testing runtime robustness
    expect(() => renderCard(buildReport(), "neon")).not.toThrow();
  });
});

describe("toJSON", () => {
  it("round-trips the report", () => {
    const r = buildReport();
    expect(JSON.parse(toJSON(r))).toEqual(r);
  });
});

describe("toMarkdown", () => {
  const md = toMarkdown(buildReport());
  it("includes the headline, persona, and sections", () => {
    expect(md).toContain("# 📊 coderecap — demo · 2025");
    expect(md).toContain("The Night Owl");
    expect(md).toContain("Most-touched files");
    expect(md).toContain("`src/engine.ts`");
  });
});
