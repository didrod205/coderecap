import pc from "picocolors";
import type { WrappedReport } from "../types.js";
import { num, pct } from "../format.js";
import { WEEKDAY_NAMES, hourLabel } from "../date.js";

const SPARK = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];

function sparkline(values: number[], peakIndex: number): string {
  const max = Math.max(...values, 1);
  let out = "";
  for (let i = 0; i < values.length; i++) {
    const v = values[i] ?? 0;
    if (v === 0) {
      out += pc.dim("▁");
      continue;
    }
    const idx = Math.min(7, Math.max(0, Math.round((v / max) * 7)));
    const ch = SPARK[idx] ?? "▁";
    out += i === peakIndex ? pc.magenta(ch) : pc.cyan(ch);
  }
  return out;
}

function label(s: string): string {
  return pc.dim(s.padEnd(16));
}

/** Build the terminal recap as a string (so it's easy to test and to pipe). */
export function renderConsole(r: WrappedReport): string {
  const t = r.totals;
  const L: string[] = [];
  const ind = "  ";

  L.push("");
  L.push(`${ind}${pc.cyan("●")} ${pc.bold("coderecap")}  ${pc.dim("·")}  ${pc.bold(r.repo)} ${pc.dim(r.period.label)}`);
  L.push(`${ind}${pc.dim("🔒 100% local — nothing was uploaded")}`);
  L.push("");

  // Persona
  L.push(`${ind}${r.persona.emoji}  ${pc.bold(pc.magenta(r.persona.title))}`);
  L.push(`${ind}   ${pc.dim(r.persona.blurb)}`);
  L.push("");

  // Hero line
  L.push(
    `${ind}${pc.bold(pc.cyan(num(t.commits)))} commits   ${pc.dim("·")}   ` +
      `${pc.bold(num(r.streaks.activeDays))} active days   ${pc.dim("·")}   ` +
      `${pc.green("+" + num(t.insertions))} ${pc.red("-" + num(t.deletions))} lines`,
  );
  L.push("");

  // Highlights
  L.push(`${ind}${pc.bold("Highlights")}`);
  L.push(
    `${ind}${label("🔥 streak")}${pc.bold(num(r.streaks.longest))} days` +
      (r.streaks.longestStart ? pc.dim(`  (${r.streaks.longestStart} → ${r.streaks.longestEnd})`) : ""),
  );
  if (r.streaks.current > 0) {
    L.push(`${ind}${label("⚡ current")}${pc.bold(num(r.streaks.current))} days and counting`);
  }
  L.push(`${ind}${label("🌙 peak hour")}${pc.bold(hourLabel(r.time.peakHour))}`);
  L.push(`${ind}${label("📅 favorite day")}${pc.bold(WEEKDAY_NAMES[r.time.peakWeekday] ?? "—")}`);
  if (t.busiestDay) {
    L.push(`${ind}${label("📈 busiest day")}${pc.bold(t.busiestDay.date)} ${pc.dim(`(${num(t.busiestDay.commits)} commits)`)}`);
  }
  L.push(`${ind}${label("📂 files")}${pc.bold(num(t.filesTouched))} touched`);
  L.push("");

  // Sparkline
  if (t.commits > 0) {
    L.push(`${ind}${pc.bold("When you commit")}  ${pc.dim("(midnight → 11pm)")}`);
    L.push(`${ind}${sparkline(r.time.byHour, r.time.peakHour)}`);
    L.push(`${ind}${pc.dim("12a   3    6    9    12p   3    6    9   11")}`);
    L.push("");
  }

  // Top files
  if (r.files.topFiles.length > 0) {
    L.push(`${ind}${pc.bold("Most-touched files")}`);
    const width = Math.min(48, Math.max(...r.files.topFiles.map((f) => f.path.length)));
    for (const f of r.files.topFiles) {
      const path = f.path.length > width ? "…" + f.path.slice(f.path.length - width + 1) : f.path.padEnd(width);
      L.push(`${ind}${pc.cyan(path)}  ${pc.dim(num(f.commits) + " commits")}`);
    }
    L.push("");
  }

  // Top words
  if (r.messages.topWords.length > 0) {
    const words = r.messages.topWords.map((w) => `${pc.bold(w.word)}${pc.dim("×" + num(w.count))}`).join(pc.dim(" · "));
    L.push(`${ind}${pc.bold("Top words")}  ${words}`);
    L.push(
      `${ind}${pc.dim(`${pct(r.messages.fixPct)} "fix" · ${pct(r.messages.wipPct)} "wip"/throwaway · avg ${Math.round(r.messages.avgLength)} chars`)}`,
    );
    L.push("");
  }

  L.push(`${ind}${pc.dim(r.author.label + " · generated locally by coderecap")}`);
  L.push("");

  return L.join("\n");
}
