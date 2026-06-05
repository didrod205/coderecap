import type { WrappedReport } from "../types.js";

/** Stable, pretty-printed JSON of the full report. */
export function toJSON(report: WrappedReport): string {
  return JSON.stringify(report, null, 2);
}
