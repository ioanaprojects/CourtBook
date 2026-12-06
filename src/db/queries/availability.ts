import { and, asc, eq, gt, lt } from "drizzle-orm";

import { db } from "@/db";
import { bookings, clubs, courts, openingHours, sports, users } from "@/db/schema";
import { buildWeekSlots, type DaySlot } from "@/lib/slot-grid";
import { zonedTimeToUtc } from "@/lib/timezone";

export type BookableCourt = {
  id: string;
  name: string;
  clubName: string;
  sportName: string;
};

export type CourtDayBooking = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  playerName: string | null;
};

export type CourtDay = {
  court: { id: string; name: string; clubName: string; timezone: string; slotMinutes: number };
  date: string;
  slots: DaySlot[];
  bookings: CourtDayBooking[];
};

export async function listBookableCourts(): Promise<BookableCourt[]> {
  return db
    .select({
      id: courts.id,
      name: courts.name,
      clubName: clubs.name,
      sportName: sports.name,
    })
    .from(courts)
    .innerJoin(clubs, eq(clubs.id, courts.clubId))
    .innerJoin(sports, eq(sports.id, courts.sportId))
    .where(and(eq(courts.isActive, true), eq(clubs.isPublished, true)))
    .orderBy(asc(clubs.name), asc(courts.name))
    .limit(30);
}

export async function listPlayers() {
  return db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.role, "player"))
    .orderBy(asc(users.name))
    .limit(10);
}

function nextDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, (day ?? 1) + 1)).toISOString().slice(0, 10);
}

export function todayIn(timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
}

export async function getCourtDay(courtId: string, date: string | null): Promise<CourtDay | null> {
  const [court] = await db
    .select({
      id: courts.id,
      name: courts.name,
      clubId: courts.clubId,
      slotMinutes: courts.slotMinutes,
      clubName: clubs.name,
      timezone: clubs.timezone,
    })
    .from(courts)
    .innerJoin(clubs, eq(clubs.id, courts.clubId))
    .where(eq(courts.id, courtId));
  if (!court) return null;

  const day = date ?? todayIn(court.timezone);
  const dayStart = zonedTimeToUtc(day, "00:00", court.timezone);
  const dayEnd = zonedTimeToUtc(nextDate(day), "00:00", court.timezone);

  const [hours, dayBookings] = await Promise.all([
    db
      .select({
        dayOfWeek: openingHours.dayOfWeek,
        opensAt: openingHours.opensAt,
        closesAt: openingHours.closesAt,
      })
      .from(openingHours)
      .where(eq(openingHours.clubId, court.clubId)),
    db
      .select({
        id: bookings.id,
        startsAt: bookings.startsAt,
        endsAt: bookings.endsAt,
        status: bookings.status,
        holdExpiresAt: bookings.holdExpiresAt,
        playerName: users.name,
      })
      .from(bookings)
      .leftJoin(users, eq(users.id, bookings.userId))
      .where(
        and(
          eq(bookings.courtId, court.id),
          lt(bookings.startsAt, dayEnd),
          gt(bookings.endsAt, dayStart),
        ),
      )
      .orderBy(asc(bookings.startsAt), asc(bookings.createdAt)),
  ]);

  const now = new Date();
  const blocking = dayBookings.filter(
    (booking) =>
      booking.status === "confirmed" ||
      (booking.status === "pending" &&
        booking.holdExpiresAt !== null &&
        booking.holdExpiresAt > now),
  );

  const [today] = buildWeekSlots({
    weekStart: day,
    timezone: court.timezone,
    slotMinutes: court.slotMinutes,
    openingHours: hours,
    bookings: blocking,
  });

  return {
    court: {
      id: court.id,
      name: court.name,
      clubName: court.clubName,
      timezone: court.timezone,
      slotMinutes: court.slotMinutes,
    },
    date: day,
    slots: today?.slots ?? [],
    bookings: dayBookings.map((booking) => ({
      id: booking.id,
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
      status: booking.status,
      playerName: booking.playerName,
    })),
  };
}
