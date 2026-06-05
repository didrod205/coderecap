import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseConfig, mergeConfig, DEFAULT_CONFIG, isValidTheme } from "../src/config.js";
import { loadConfig } from "../src/load-config.js";

describe("parseConfig", () => {
  it("keeps valid fields and ignores junk", () => {
    const p = parseConfig({ authors: ["a@x.com", 5], identifyBy: "name", theme: "candy", top: 7, bogus: true });
    expect(p.authors).toEqual(["a@x.com"]); // non-strings dropped
    expect(p.identifyBy).toBe("name");
    expect(p.theme).toBe("candy");
    expect(p.top).toBe(7);
    expect("bogus" in p).toBe(false);
  });

  it("clamps top and rejects invalid enums", () => {
    expect(parseConfig({ top: 1000 }).top).toBe(50);
    expect(parseConfig({ top: 0 }).top).toBe(1);
    expect(parseConfig({ theme: "neon" }).theme).toBeUndefined();
    expect(parseConfig({ identifyBy: "uuid" }).identifyBy).toBeUndefined();
  });

  it("returns an empty object for non-objects", () => {
    expect(parseConfig(null)).toEqual({});
    expect(parseConfig("nope")).toEqual({});
  });
});

describe("mergeConfig", () => {
  it("overlays only provided keys", () => {
    const merged = mergeConfig(DEFAULT_CONFIG, { theme: "dark", top: 3 });
    expect(merged.theme).toBe("dark");
    expect(merged.top).toBe(3);
    expect(merged.identifyBy).toBe(DEFAULT_CONFIG.identifyBy);
  });
});

describe("isValidTheme", () => {
  it("accepts known themes only", () => {
    expect(isValidTheme("tokyonight")).toBe(true);
    expect(isValidTheme("rainbow")).toBe(false);
  });
});

describe("loadConfig", () => {
  it("returns defaults when no file is found", () => {
    const dir = mkdtempSync(join(tmpdir(), "coderecap-"));
    try {
      const { config, path } = loadConfig(dir);
      expect(path).toBeNull();
      expect(config).toEqual(DEFAULT_CONFIG);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reads and merges a config file", () => {
    const dir = mkdtempSync(join(tmpdir(), "coderecap-"));
    try {
      writeFileSync(join(dir, "coderecap.config.json"), JSON.stringify({ theme: "light", top: 9 }));
      const { config } = loadConfig(dir);
      expect(config.theme).toBe("light");
      expect(config.top).toBe(9);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("throws a friendly error for a missing explicit path", () => {
    expect(() => loadConfig(tmpdir(), "does-not-exist.json")).toThrow(/not found/i);
  });

  it("throws on malformed JSON", () => {
    const dir = mkdtempSync(join(tmpdir(), "coderecap-"));
    try {
      const file = join(dir, "bad.json");
      writeFileSync(file, "{ not json ");
      expect(() => loadConfig(dir, file)).toThrow(/parse/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
