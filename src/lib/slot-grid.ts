import { zonedTimeToUtc } from "@/lib/timezone";

export type DaySlot = { time: string; status: "free" | "taken" };
export type WeekDay = { date: string; dayOfWeek: number; slots: DaySlot[] };

type OpeningHoursRow = { dayOfWeek: number; opensAt: string; closesAt: string };
type BookingRange = { startsAt: Date; endsAt: Date; status: string };

const BLOCKING_STATUSES = new Set(["pending", "confirmed"]);

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, (day ?? 1) + days))
    .toISOString()
    .slice(0, 10);
}

function dayOfWeekOf(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1)).getUTCDay();
}

function timeToMinutes(time: string): number {
  const parts = time.split(":");
  return Number(parts[0] ?? 0) * 60 + Number(parts[1] ?? 0);
}

function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function buildWeekSlots({
  weekStart,
  timezone,
  slotMinutes,
  openingHours,
  bookings,
}: {
  weekStart: string;
  timezone: string;
  slotMinutes: number;
  openingHours: OpeningHoursRow[];
  bookings: BookingRange[];
}): WeekDay[] {
  const activeBookings = bookings.filter((booking) => BLOCKING_STATUSES.has(booking.status));

  return Array.from({ length: 7 }, (_, offset) => {
    const date = addDays(weekStart, offset);
    const dayOfWeek = dayOfWeekOf(date);
    const hours = openingHours.find((row) => row.dayOfWeek === dayOfWeek);
    if (!hours) return { date, dayOfWeek, slots: [] };

    const startMinutes = timeToMinutes(hours.opensAt);
    const endMinutes = timeToMinutes(hours.closesAt);
    const slots: DaySlot[] = [];

    for (let minute = startMinutes; minute + slotMinutes <= endMinutes; minute += slotMinutes) {
      const time = minutesToTime(minute);
      const slotStart = zonedTimeToUtc(date, time, timezone);
      const slotEnd = zonedTimeToUtc(date, minutesToTime(minute + slotMinutes), timezone);
      const taken = activeBookings.some(
        (booking) => slotStart < booking.endsAt && booking.startsAt < slotEnd,
      );
      slots.push({ time, status: taken ? "taken" : "free" });
    }

    return { date, dayOfWeek, slots };
  });
}
