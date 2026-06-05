import type { Config, Theme } from "./types.js";

export const DEFAULT_CONFIG: Config = {
  authors: [],
  identifyBy: "email",
  excludePaths: [
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "bun.lockb",
    "composer.lock",
    "Cargo.lock",
    "go.sum",
    "node_modules/",
    "dist/",
    "build/",
    "vendor/",
    ".min.",
  ],
  theme: "tokyonight",
  top: 5,
};

export const CONFIG_FILENAMES = [
  "coderecap.config.json",
  ".coderecaprc.json",
  ".coderecaprc",
];

const THEMES: Theme[] = ["tokyonight", "dark", "light", "candy"];

function asStringArray(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  return v.filter((x): x is string => typeof x === "string");
}

/** Coerce arbitrary parsed JSON into a safe partial config (unknown keys ignored). */
export function parseConfig(raw: unknown): Partial<Config> {
  if (!raw || typeof raw !== "object") return {};
  const o = raw as Record<string, unknown>;
  const out: Partial<Config> = {};

  const authors = asStringArray(o["authors"]);
  if (authors) out.authors = authors;

  if (o["identifyBy"] === "email" || o["identifyBy"] === "name") {
    out.identifyBy = o["identifyBy"];
  }

  const excludePaths = asStringArray(o["excludePaths"]);
  if (excludePaths) out.excludePaths = excludePaths;

  if (typeof o["theme"] === "string" && (THEMES as string[]).includes(o["theme"])) {
    out.theme = o["theme"] as Theme;
  }

  if (typeof o["top"] === "number" && Number.isFinite(o["top"])) {
    out.top = Math.max(1, Math.min(50, Math.floor(o["top"])));
  }

  return out;
}

export function mergeConfig(base: Config, override: Partial<Config>): Config {
  return {
    authors: override.authors ?? base.authors,
    identifyBy: override.identifyBy ?? base.identifyBy,
    excludePaths: override.excludePaths ?? base.excludePaths,
    theme: override.theme ?? base.theme,
    top: override.top ?? base.top,
  };
}

export function isValidTheme(t: string): t is Theme {
  return (THEMES as string[]).includes(t);
}
