import type { WrappedReport, Theme } from "./types.js";
import { num } from "./format.js";
import { WEEKDAY_SHORT, hourLabel } from "./date.js";
import { xmlEscape, ellipsize } from "./format.js";

interface Palette {
  bgTop: string;
  bgBottom: string;
  text: string;
  dim: string;
  accent: string;
  accent2: string;
  card: string;
}

const THEMES: Record<Theme, Palette> = {
  tokyonight: {
    bgTop: "#1a1b26",
    bgBottom: "#24283b",
    text: "#c0caf5",
    dim: "#565f89",
    accent: "#7aa2f7",
    accent2: "#bb9af7",
    card: "#1f2335",
  },
  dark: {
    bgTop: "#0d1117",
    bgBottom: "#161b22",
    text: "#e6edf3",
    dim: "#8b949e",
    accent: "#58a6ff",
    accent2: "#3fb950",
    card: "#161b22",
  },
  light: {
    bgTop: "#ffffff",
    bgBottom: "#eef2f7",
    text: "#111827",
    dim: "#6b7280",
    accent: "#2563eb",
    accent2: "#7c3aed",
    card: "#f3f4f6",
  },
  candy: {
    bgTop: "#ff6ec4",
    bgBottom: "#7873f5",
    text: "#ffffff",
    dim: "#ffe3f4",
    accent: "#ffffff",
    accent2: "#fff27a",
    card: "rgba(255,255,255,0.14)",
  },
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, system-ui, sans-serif";
const MONO = "'SF Mono', 'JetBrains Mono', 'Fira Code', ui-monospace, Menlo, Consolas, monospace";

const W = 1080;
const H = 1350;
const PAD = 80;

interface TextOpts {
  size: number;
  fill: string;
  weight?: number;
  anchor?: "start" | "middle" | "end";
  family?: string;
  opacity?: number;
}

function text(x: number, y: number, content: string, o: TextOpts): string {
  const anchor = o.anchor ?? "start";
  const weight = o.weight ?? 400;
  const family = o.family ?? FONT;
  const op = o.opacity === undefined ? "" : ` opacity="${o.opacity}"`;
  return `<text x="${x}" y="${y}" font-family="${family}" font-size="${o.size}" font-weight="${weight}" fill="${o.fill}" text-anchor="${anchor}"${op}>${xmlEscape(content)}</text>`;
}

function rect(x: number, y: number, w: number, h: number, rx: number, fill: string): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
}

function statCard(x: number, y: number, w: number, h: number, p: Palette, value: string, label: string): string {
  return (
    rect(x, y, w, h, 22, p.card) +
    text(x + w / 2, y + 78, value, { size: 56, weight: 800, fill: p.text, anchor: "middle", family: MONO }) +
    text(x + w / 2, y + 122, label, { size: 24, weight: 500, fill: p.dim, anchor: "middle" })
  );
}

function histogram(report: WrappedReport, p: Palette, top: number): string {
  const byHour = report.time.byHour;
  const max = Math.max(...byHour, 1);
  const areaX = PAD;
  const areaW = W - PAD * 2;
  const baseY = top + 164;
  const maxBarH = 120;
  const slot = areaW / 24;
  const barW = slot * 0.62;

  let bars = "";
  for (let h = 0; h < 24; h++) {
    const count = byHour[h] ?? 0;
    const bh = Math.max(count > 0 ? 4 : 0, Math.round((count / max) * maxBarH));
    const bx = areaX + h * slot + (slot - barW) / 2;
    const by = baseY - bh;
    const fill = h === report.time.peakHour ? p.accent2 : p.accent;
    bars += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh}" rx="3" fill="${fill}"/>`;
  }
  // Hour ticks at 0 / 6 / 12 / 18 / 23
  let ticks = "";
  for (const h of [0, 6, 12, 18, 23]) {
    const tx = areaX + h * slot + slot / 2;
    ticks += text(tx, baseY + 34, String(h).padStart(2, "0"), { size: 20, fill: p.dim, anchor: "middle", family: MONO });
  }

  return (
    text(areaX, top, "When you commit", { size: 28, weight: 700, fill: p.text }) +
    text(W - PAD, top, `peak ${hourLabel(report.time.peakHour)}`, { size: 24, weight: 600, fill: p.accent2, anchor: "end" }) +
    bars +
    ticks
  );
}

/** Render the full recap as a self-contained, shareable SVG string. */
export function renderCard(report: WrappedReport, theme: Theme = "tokyonight"): string {
  const p = THEMES[theme] ?? THEMES.tokyonight;
  const t = report.totals;
  const parts: string[] = [];

  // Background + subtle accent glow.
  parts.push(`<defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${p.bgTop}"/>
      <stop offset="100%" stop-color="${p.bgBottom}"/>
    </linearGradient>
    <radialGradient id="glow" cx="80%" cy="8%" r="60%">
      <stop offset="0%" stop-color="${p.accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>`);
  parts.push(`<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
  parts.push(`<rect width="${W}" height="${H}" fill="url(#glow)"/>`);

  // Header
  parts.push(`<circle cx="${PAD + 9}" cy="84" r="9" fill="${p.accent}"/>`);
  parts.push(text(PAD + 30, 92, "coderecap", { size: 30, weight: 800, fill: p.text }));
  parts.push(text(W - PAD, 92, "🔒 nothing uploaded", { size: 24, weight: 500, fill: p.dim, anchor: "end" }));

  // Repo · period
  parts.push(text(PAD, 188, `${ellipsize(report.repo, 22)} · ${report.period.label}`, { size: 44, weight: 700, fill: p.text }));

  // Persona hero
  parts.push(text(PAD, 330, report.persona.emoji, { size: 120, fill: p.text }));
  parts.push(text(PAD + 170, 300, report.persona.title, { size: 60, weight: 800, fill: p.accent }));
  parts.push(text(PAD + 170, 348, ellipsize(report.persona.blurb, 42), { size: 27, weight: 500, fill: p.dim }));

  // Hero line: commits + churn
  parts.push(
    text(PAD, 470, num(t.commits), { size: 110, weight: 800, fill: p.text, family: MONO }) +
      text(PAD + 12, 520, "commits", { size: 30, weight: 600, fill: p.dim }),
  );
  parts.push(
    text(W - PAD, 440, `+${num(t.insertions)}`, { size: 40, weight: 800, fill: p.accent, anchor: "end", family: MONO }) +
      text(W - PAD, 492, `-${num(t.deletions)}`, { size: 40, weight: 800, fill: p.accent2, anchor: "end", family: MONO }) +
      text(W - PAD, 528, "lines changed", { size: 24, weight: 500, fill: p.dim, anchor: "end" }),
  );

  // Stat grid 2×2
  const gridTop = 590;
  const gap = 24;
  const cw = (W - PAD * 2 - gap) / 2;
  const ch = 150;
  const day = WEEKDAY_SHORT[report.time.peakWeekday] ?? "—";
  parts.push(statCard(PAD, gridTop, cw, ch, p, num(report.streaks.activeDays), "active days"));
  parts.push(statCard(PAD + cw + gap, gridTop, cw, ch, p, `${num(report.streaks.longest)}`, "longest streak (days)"));
  parts.push(statCard(PAD, gridTop + ch + gap, cw, ch, p, hourLabel(report.time.peakHour), "peak hour"));
  parts.push(statCard(PAD + cw + gap, gridTop + ch + gap, cw, ch, p, day, "favorite day"));

  // Histogram
  parts.push(histogram(report, p, gridTop + 2 * ch + gap + 42));

  // Top file
  const topFile = report.files.topFiles[0];
  if (topFile) {
    parts.push(
      text(PAD, H - 132, "Most-touched file", { size: 24, weight: 600, fill: p.dim }) +
        text(PAD, H - 96, `${ellipsize(topFile.path, 40)}`, { size: 32, weight: 700, fill: p.text, family: MONO }) +
        text(W - PAD, H - 96, `${num(topFile.commits)} commits`, { size: 28, weight: 600, fill: p.accent, anchor: "end" }),
    );
  }

  // Footer
  parts.push(`<line x1="${PAD}" y1="${H - 64}" x2="${W - PAD}" y2="${H - 64}" stroke="${p.dim}" stroke-opacity="0.3" stroke-width="1"/>`);
  parts.push(text(PAD, H - 32, ellipsize(report.author.label, 34), { size: 24, weight: 500, fill: p.dim }));
  parts.push(text(W - PAD, H - 32, "github.com/didrod205/coderecap", { size: 24, weight: 500, fill: p.dim, anchor: "end" }));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="coderecap card for ${xmlEscape(report.repo)}">${parts.join("")}</svg>`;
}
