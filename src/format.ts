// Pure formatting helpers. We avoid toLocaleString so output is identical on
// every machine (important for deterministic tests and reproducible cards).

/** 1234567 -> "1,234,567". */
export function num(n: number): string {
  const neg = n < 0;
  const s = Math.abs(Math.round(n)).toString();
  let out = "";
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ",";
    out += s[i];
  }
  return neg ? `-${out}` : out;
}

/** Round to a whole percent: 42.7 -> "43%". */
export function pct(n: number): string {
  return `${Math.round(n)}%`;
}

/** A unicode block bar scaled to `max`, `width` chars wide. */
export function bar(value: number, max: number, width: number, full = "█", empty = " "): string {
  if (max <= 0 || width <= 0) return empty.repeat(Math.max(0, width));
  const filled = Math.round((value / max) * width);
  const clamped = Math.max(0, Math.min(width, filled));
  return full.repeat(clamped) + empty.repeat(width - clamped);
}

/** Truncate with an ellipsis to a max length. */
export function ellipsize(s: string, max: number): string {
  if (s.length <= max) return s;
  if (max <= 1) return s.slice(0, max);
  return s.slice(0, max - 1) + "…";
}

/** Escape the five XML entities for safe SVG text. */
export function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
