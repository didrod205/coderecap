import { describe, it, expect } from "vitest";
import { derivePersona, PERSONAS } from "../src/stats/persona.js";
import type { TimeStats, StreakStats, MessageStats, Totals } from "../src/types.js";

const time = (over: Partial<TimeStats> = {}): TimeStats => ({
  byHour: new Array(24).fill(0),
  byWeekday: new Array(7).fill(0),
  peakHour: 0,
  peakWeekday: 0,
  nightOwlPct: 0,
  earlyBirdPct: 0,
  weekendPct: 0,
  ...over,
});
const streaks = (over: Partial<StreakStats> = {}): StreakStats => ({ longest: 0, current: 0, activeDays: 100, ...over });
const messages = (over: Partial<MessageStats> = {}): MessageStats => ({
  topWords: [],
  avgLength: 20,
  wipPct: 0,
  fixPct: 0,
  longestSubject: "",
  shortestSubject: "",
  ...over,
});
const totals = (over: Partial<Totals> = {}): Totals => ({
  commits: 100,
  insertions: 1000,
  deletions: 500,
  filesTouched: 20,
  busiestDay: null,
  ...over,
});

const base = { time: time(), streaks: streaks(), messages: messages(), totals: totals() };

describe("derivePersona", () => {
  it("prioritizes the night owl", () => {
    expect(derivePersona({ ...base, time: time({ nightOwlPct: 40 }) }).id).toBe("night-owl");
  });
  it("detects the early bird", () => {
    expect(derivePersona({ ...base, time: time({ earlyBirdPct: 40 }) }).id).toBe("early-bird");
  });
  it("detects the weekend warrior", () => {
    expect(derivePersona({ ...base, time: time({ weekendPct: 45 }) }).id).toBe("weekend-warrior");
  });
  it("detects the firefighter from fix-heavy messages", () => {
    expect(derivePersona({ ...base, messages: messages({ fixPct: 35 }) }).id).toBe("firefighter");
  });
  it("detects the stream-of-consciousness committer", () => {
    expect(derivePersona({ ...base, messages: messages({ wipPct: 35 }) }).id).toBe("stream-of-consciousness");
  });
  it("detects the marathoner from a long streak", () => {
    expect(derivePersona({ ...base, streaks: streaks({ longest: 20 }) }).id).toBe("marathoner");
  });
  it("detects the machine from many commits per active day", () => {
    expect(derivePersona({ ...base, totals: totals({ commits: 100 }), streaks: streaks({ activeDays: 8 }) }).id).toBe("machine");
  });
  it("detects the surgeon from tiny precise commits", () => {
    expect(derivePersona({ ...base, totals: totals({ commits: 20, insertions: 100, deletions: 40 }) }).id).toBe("surgeon");
  });
  it("detects the bulldozer from huge commits", () => {
    expect(derivePersona({ ...base, totals: totals({ commits: 10, insertions: 4000, deletions: 1000 }) }).id).toBe("bulldozer");
  });
  it("falls back to the steady builder", () => {
    expect(derivePersona(base).id).toBe("steady-builder");
  });
});

describe("PERSONAS", () => {
  it("every persona has the required fields", () => {
    for (const p of Object.values(PERSONAS)) {
      expect(p.id).toBeTruthy();
      expect(p.title).toBeTruthy();
      expect(p.emoji).toBeTruthy();
      expect(p.blurb).toBeTruthy();
    }
  });
});
