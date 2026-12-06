import { describe, expect, it } from "vitest";

import { zonedTimeToUtc } from "@/lib/timezone";

describe("zonedTimeToUtc", () => {
  it("converts a club-local time to the matching UTC instant", () => {
    const utc = zonedTimeToUtc("2026-06-15", "10:00", "Europe/Bucharest");
    expect(utc.toISOString()).toBe("2026-06-15T07:00:00.000Z");
  });

  it("keeps the same UTC calendar day for a local evening in a positive-offset timezone", () => {
    const utc = zonedTimeToUtc("2026-06-15", "22:00", "Europe/Bucharest");
    expect(utc.toISOString()).toBe("2026-06-15T19:00:00.000Z");
  });

  it("picks the correct offset on each side of a DST change", () => {
    const beforeDst = zonedTimeToUtc("2026-03-28", "10:00", "Europe/Bucharest");
    const afterDst = zonedTimeToUtc("2026-03-30", "10:00", "Europe/Bucharest");
    expect(beforeDst.toISOString()).toBe("2026-03-28T08:00:00.000Z");
    expect(afterDst.toISOString()).toBe("2026-03-30T07:00:00.000Z");
  });

  it("shifts the UTC calendar date for a negative-offset timezone", () => {
    const utc = zonedTimeToUtc("2026-06-15", "22:00", "America/New_York");
    expect(utc.toISOString()).toBe("2026-06-16T02:00:00.000Z");
  });
});
