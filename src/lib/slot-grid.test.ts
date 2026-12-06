import { describe, expect, it } from "vitest";

import { buildWeekSlots } from "@/lib/slot-grid";

const MONDAY_9_TO_11 = [{ dayOfWeek: 1, opensAt: "09:00", closesAt: "11:00" }];

describe("buildWeekSlots", () => {
  it("marks a slot taken when a confirmed booking covers it", () => {
    const week = buildWeekSlots({
      weekStart: "2026-06-15",
      timezone: "Europe/Bucharest",
      slotMinutes: 60,
      openingHours: MONDAY_9_TO_11,
      bookings: [
        {
          startsAt: new Date("2026-06-15T06:00:00.000Z"),
          endsAt: new Date("2026-06-15T07:00:00.000Z"),
          status: "confirmed",
        },
      ],
    });
    const monday = week.find((day) => day.dayOfWeek === 1);
    expect(monday?.slots).toEqual([
      { time: "09:00", status: "taken" },
      { time: "10:00", status: "free" },
    ]);
  });

  it("leaves a slot free when no booking overlaps it", () => {
    const week = buildWeekSlots({
      weekStart: "2026-06-15",
      timezone: "Europe/Bucharest",
      slotMinutes: 60,
      openingHours: MONDAY_9_TO_11,
      bookings: [],
    });
    expect(week.find((day) => day.dayOfWeek === 1)?.slots).toEqual([
      { time: "09:00", status: "free" },
      { time: "10:00", status: "free" },
    ]);
  });

  it("does not block on a cancelled booking", () => {
    const week = buildWeekSlots({
      weekStart: "2026-06-15",
      timezone: "Europe/Bucharest",
      slotMinutes: 60,
      openingHours: MONDAY_9_TO_11,
      bookings: [
        {
          startsAt: new Date("2026-06-15T06:00:00.000Z"),
          endsAt: new Date("2026-06-15T07:00:00.000Z"),
          status: "cancelled",
        },
      ],
    });
    expect(
      week.find((day) => day.dayOfWeek === 1)?.slots.every((slot) => slot.status === "free"),
    ).toBe(true);
  });

  it("marks both slots taken when one booking spans two of them", () => {
    const week = buildWeekSlots({
      weekStart: "2026-06-15",
      timezone: "Europe/Bucharest",
      slotMinutes: 60,
      openingHours: MONDAY_9_TO_11,
      bookings: [
        {
          startsAt: new Date("2026-06-15T06:00:00.000Z"),
          endsAt: new Date("2026-06-15T08:00:00.000Z"),
          status: "confirmed",
        },
      ],
    });
    expect(
      week.find((day) => day.dayOfWeek === 1)?.slots.every((slot) => slot.status === "taken"),
    ).toBe(true);
  });

  it("produces no slots on a day with no opening-hours row", () => {
    const week = buildWeekSlots({
      weekStart: "2026-06-15",
      timezone: "Europe/Bucharest",
      slotMinutes: 60,
      openingHours: MONDAY_9_TO_11,
      bookings: [],
    });
    const tuesday = week.find((day) => day.dayOfWeek === 2);
    expect(tuesday?.slots).toEqual([]);
  });

  it("matches a booking against the right local day even when the slot crosses the UTC date line", () => {
    const week = buildWeekSlots({
      weekStart: "2026-06-15",
      timezone: "America/New_York",
      slotMinutes: 60,
      openingHours: [{ dayOfWeek: 1, opensAt: "21:00", closesAt: "23:00" }],
      bookings: [
        {
          // 22:00 New York time on the Monday is 02:00 UTC on Tuesday.
          startsAt: new Date("2026-06-16T02:00:00.000Z"),
          endsAt: new Date("2026-06-16T03:00:00.000Z"),
          status: "confirmed",
        },
      ],
    });
    const monday = week.find((day) => day.dayOfWeek === 1);
    expect(monday?.slots).toEqual([
      { time: "21:00", status: "free" },
      { time: "22:00", status: "taken" },
    ]);
  });
});
