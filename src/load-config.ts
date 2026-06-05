import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import type { Config } from "./types.js";
import { DEFAULT_CONFIG, CONFIG_FILENAMES, parseConfig, mergeConfig } from "./config.js";

export interface LoadedConfig {
  config: Config;
  /** Absolute path of the config file used, or null if defaults were used. */
  path: string | null;
}

/** Walk up from `startDir` looking for a coderecap config file. */
function findConfigFile(startDir: string, explicit?: string): string | null {
  if (explicit) {
    const abs = resolve(startDir, explicit);
    return existsSync(abs) ? abs : null;
  }
  let dir = resolve(startDir);
  // Walk up to the filesystem root.
  while (true) {
    for (const name of CONFIG_FILENAMES) {
      const candidate = resolve(dir, name);
      if (existsSync(candidate)) return candidate;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * Load + merge config. Throws a friendly Error if an explicit config path is
 * given but missing or malformed.
 */
export function loadConfig(startDir: string, explicit?: string): LoadedConfig {
  const file = findConfigFile(startDir, explicit);
  if (!file) {
    if (explicit) {
      throw new Error(`Config file not found: ${explicit}`);
    }
    return { config: DEFAULT_CONFIG, path: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    throw new Error(`Could not parse config ${file}: ${(err as Error).message}`);
  }

  return { config: mergeConfig(DEFAULT_CONFIG, parseConfig(parsed)), path: file };
}
