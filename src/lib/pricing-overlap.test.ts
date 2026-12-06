import { describe, expect, it } from "vitest";

import { findConflict, resolveActiveRule, type PricingRuleLike } from "@/lib/pricing-overlap";

const OFF_PEAK: PricingRuleLike = {
  id: "off-peak",
  sportId: "tennis",
  daysOfWeek: [1, 2],
  startTime: "08:00",
  endTime: "17:00",
};

const EVENING: PricingRuleLike = {
  id: "evening",
  sportId: null,
  daysOfWeek: [1, 2],
  startTime: "17:00",
  endTime: "22:00",
};

describe("findConflict", () => {
  it("does not flag rules that only touch at the boundary", () => {
    expect(findConflict(OFF_PEAK, [OFF_PEAK, EVENING])).toBeNull();
  });

  it("flags an all-sports rule that overlaps a sport-specific one", () => {
    const candidate = { ...EVENING, id: "late", startTime: "16:00" };
    expect(findConflict(candidate, [OFF_PEAK])?.id).toBe("off-peak");
  });

  it("flags rules that share only one day", () => {
    const candidate = { ...OFF_PEAK, id: "other", daysOfWeek: [2, 3] };
    expect(findConflict(candidate, [OFF_PEAK])?.id).toBe("off-peak");
  });
});

describe("resolveActiveRule", () => {
  it("picks the rule covering the time", () => {
    const rule = resolveActiveRule({ dayOfWeek: 1, time: "09:00", sportId: "tennis" }, [
      OFF_PEAK,
      EVENING,
    ]);
    expect(rule?.id).toBe("off-peak");
  });

  it("treats the end time as exclusive", () => {
    const rule = resolveActiveRule({ dayOfWeek: 1, time: "17:00", sportId: "tennis" }, [
      OFF_PEAK,
      EVENING,
    ]);
    expect(rule?.id).toBe("evening");
  });

  it("prefers a sport-specific rule over an all-sports one", () => {
    const allDay = { ...EVENING, id: "all-day", startTime: "08:00" };
    const rule = resolveActiveRule({ dayOfWeek: 1, time: "10:00", sportId: "tennis" }, [
      allDay,
      OFF_PEAK,
    ]);
    expect(rule?.id).toBe("off-peak");
  });

  it("accepts database time values with seconds", () => {
    const rule = resolveActiveRule({ dayOfWeek: 1, time: "09:00", sportId: "tennis" }, [
      { ...OFF_PEAK, startTime: "08:00:00", endTime: "17:00:00" },
    ]);
    expect(rule?.id).toBe("off-peak");
  });

  it("returns null when nothing covers the time", () => {
    expect(
      resolveActiveRule({ dayOfWeek: 0, time: "09:00", sportId: "tennis" }, [OFF_PEAK, EVENING]),
    ).toBeNull();
  });
});
