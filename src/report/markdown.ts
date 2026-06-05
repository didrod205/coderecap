import type { WrappedReport } from "../types.js";
import { num, pct, bar } from "../format.js";
import { WEEKDAY_NAMES, hourLabel } from "../date.js";

/** A shareable Markdown recap — drop it in a gist, a PR, or a README. */
export function toMarkdown(r: WrappedReport): string {
  const L: string[] = [];
  const t = r.totals;

  L.push(`# 📊 coderecap — ${r.repo} · ${r.period.label}`);
  L.push("");
  L.push(`> **${r.persona.emoji} ${r.persona.title}** — ${r.persona.blurb}`);
  L.push("");
  L.push(
    `**${r.author.label}** · ${num(t.commits)} commits · ${num(r.streaks.activeDays)} active days · ` +
      `+${num(t.insertions)} / -${num(t.deletions)} lines`,
  );
  L.push("");

  L.push("## Highlights");
  L.push(
    `- 🔥 **Longest streak:** ${num(r.streaks.longest)} day${r.streaks.longest === 1 ? "" : "s"}` +
      (r.streaks.longestStart ? ` (${r.streaks.longestStart} → ${r.streaks.longestEnd})` : ""),
  );
  L.push(`- 🌙 **Peak hour:** ${hourLabel(r.time.peakHour)}`);
  L.push(`- 📅 **Favorite day:** ${WEEKDAY_NAMES[r.time.peakWeekday]}`);
  if (t.busiestDay) {
    L.push(`- 📈 **Busiest day:** ${t.busiestDay.date} (${num(t.busiestDay.commits)} commits)`);
  }
  L.push(`- 📂 **Files touched:** ${num(t.filesTouched)}`);
  L.push("");

  if (t.commits > 0) {
    L.push("## When you commit");
    L.push("```");
    const max = Math.max(...r.time.byHour, 1);
    for (let h = 0; h < 24; h++) {
      const label = String(h).padStart(2, "0");
      const count = r.time.byHour[h] ?? 0;
      L.push(`${label}  ${bar(count, max, 24, "█", "·")} ${num(count)}`);
    }
    L.push("```");
    L.push("");
  }

  if (r.files.topFiles.length > 0) {
    L.push("## Most-touched files");
    L.push("");
    L.push("| File | Commits | Churn |");
    L.push("| ---- | ------: | ----: |");
    for (const f of r.files.topFiles) {
      L.push(`| \`${f.path}\` | ${num(f.commits)} | ${num(f.churn)} |`);
    }
    L.push("");
  }

  if (r.messages.topWords.length > 0) {
    L.push("## Your commit-message vocabulary");
    L.push("");
    L.push(r.messages.topWords.map((w) => `\`${w.word}\` ×${num(w.count)}`).join(" · "));
    L.push("");
    L.push(
      `*${pct(r.messages.fixPct)} start with "fix" · ${pct(r.messages.wipPct)} look like "wip"/throwaway · ` +
        `avg subject ${Math.round(r.messages.avgLength)} chars.*`,
    );
    L.push("");
  }

  L.push("---");
  L.push("");
  L.push("<sub>Generated locally by [coderecap](https://github.com/didrod205/coderecap) — nothing was uploaded.</sub>");

  return L.join("\n") + "\n";
}
