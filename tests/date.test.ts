import { describe, it, expect } from "vitest";
import { dayOfWeek, toOrdinal, hourLabel, parseDate } from "../src/date.js";

describe("dayOfWeek", () => {
  it("matches known dates (0=Sunday)", () => {
    expect(dayOfWeek(1970, 1, 1)).toBe(4); // Thursday
    expect(dayOfWeek(2000, 1, 1)).toBe(6); // Saturday
    expect(dayOfWeek(2025, 6, 5)).toBe(4); // Thursday
    expect(dayOfWeek(2026, 6, 5)).toBe(5); // Friday
  });
});

describe("toOrdinal", () => {
  it("gives consecutive days a difference of 1", () => {
    expect(toOrdinal(2025, 3, 2) - toOrdinal(2025, 3, 1)).toBe(1);
  });
  it("handles month and year boundaries", () => {
    expect(toOrdinal(2025, 2, 1) - toOrdinal(2025, 1, 31)).toBe(1);
    expect(toOrdinal(2025, 1, 1) - toOrdinal(2024, 12, 31)).toBe(1);
  });
  it("handles a leap day", () => {
    expect(toOrdinal(2024, 3, 1) - toOrdinal(2024, 2, 29)).toBe(1);
  });
  it("anchors 1970-01-01 at 0", () => {
    expect(toOrdinal(1970, 1, 1)).toBe(0);
  });
});

describe("hourLabel", () => {
  it("formats 12-hour clock", () => {
    expect(hourLabel(0)).toBe("12 AM");
    expect(hourLabel(11)).toBe("11 AM");
    expect(hourLabel(12)).toBe("12 PM");
    expect(hourLabel(13)).toBe("1 PM");
    expect(hourLabel(23)).toBe("11 PM");
  });
});

describe("parseDate", () => {
  it("splits YYYY-MM-DD", () => {
    expect(parseDate("2025-12-31")).toEqual({ y: 2025, m: 12, d: 31 });
  });
});
