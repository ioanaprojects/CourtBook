/**
 * Dev seed: ~20 clubs in 3 cities with courts, hours, pricing and some bookings.
 *
 *   npm run db:seed
 *
 * Idempotent: it wipes catalog + booking data and seed users, then recreates them.
 * Never run it against production.
 */
import { fakerRO as faker } from "@faker-js/faker";
import { like } from "drizzle-orm";

import { db } from "./index";
import {
  bookings,
  clubs,
  courts,
  openingHours,
  payments,
  pricingRules,
  sports,
  users,
} from "./schema";

faker.seed(42);

const SEED_EMAIL_DOMAIN = "seed.courtbook.dev";
const TIMEZONE = "Europe/Bucharest";
const BOOKING_DAYS_AHEAD = 14;

type SurfaceValue = NonNullable<typeof courts.$inferInsert.surface>;

const SPORTS: {
  id: string;
  name: string;
  basePriceCents: number;
  slotMinutes: number;
  surfaces: SurfaceValue[];
}[] = [
  {
    id: "tennis",
    name: "Tennis",
    basePriceCents: 8000,
    slotMinutes: 60,
    surfaces: ["clay", "hard"],
  },
  {
    id: "padel",
    name: "Padel",
    basePriceCents: 12000,
    slotMinutes: 90,
    surfaces: ["artificial_grass"],
  },
  {
    id: "table-tennis",
    name: "Table tennis",
    basePriceCents: 4000,
    slotMinutes: 60,
    surfaces: ["wood"],
  },
  {
    id: "badminton",
    name: "Badminton",
    basePriceCents: 5000,
    slotMinutes: 60,
    surfaces: ["synthetic", "wood"],
  },
  { id: "squash", name: "Squash", basePriceCents: 7000, slotMinutes: 60, surfaces: ["wood"] },
];

const CITIES = [
  { name: "Iași", lat: 47.1585, lng: 27.6014, clubCount: 7 },
  { name: "Cluj-Napoca", lat: 46.7712, lng: 23.6236, clubCount: 7 },
  { name: "București", lat: 44.4268, lng: 26.1025, clubCount: 6 },
];

const NAME_PREFIXES = [
  "Ace",
  "Baseline",
  "Smash",
  "Rally",
  "Net Point",
  "Match Point",
  "Top Spin",
  "Volley",
  "Deuce",
  "Center Court",
  "Love All",
  "Advantage",
  "Drop Shot",
  "Slice",
  "Grand Slam",
  "Tie Break",
  "Set Point",
  "Backhand",
  "Forehand",
  "Golden Set",
];
const NAME_SUFFIXES = ["Club", "Sports Center", "Arena", "Racket Club", "Sports Park"];
const AMENITIES = [
  "Parking",
  "Showers",
  "Locker rooms",
  "Equipment rental",
  "Café",
  "Coaching",
  "Floodlights",
  "Wi-Fi",
  "Pro shop",
  "Kids area",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function hhmm(hours: number) {
  return `${String(hours).padStart(2, "0")}:00`;
}

function roundTo(value: number, step: number) {
  return Math.round(value / step) * step;
}

/** Offset (ms) between the given timezone and UTC at a specific instant. */
function tzOffsetMs(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return asUtc - instant.getTime();
}

/** Wall-clock time in a timezone -> UTC Date. Good enough for seed data. */
function zonedToUtc(day: Date, hour: number, timeZone: string) {
  const guess = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour));
  return new Date(guess.getTime() - tzOffsetMs(guess, timeZone));
}

type DayHours = { dayOfWeek: number; opens: number; closes: number };

function makeWeeklyHours(): DayHours[] {
  const weekdayOpen = faker.helpers.arrayElement([6, 7, 8]);
  const weekdayClose = faker.helpers.arrayElement([22, 23]);
  const closedOnSunday = faker.datatype.boolean({ probability: 0.2 });

  const hours: DayHours[] = [];
  for (let day = 1; day <= 5; day++) {
    hours.push({ dayOfWeek: day, opens: weekdayOpen, closes: weekdayClose });
  }
  hours.push({ dayOfWeek: 6, opens: 8, closes: 22 });
  if (!closedOnSunday) hours.push({ dayOfWeek: 0, opens: 9, closes: 21 });
  return hours;
}

const PEAK_START_HOUR = 17;

function priceFor(
  basePriceCents: number,
  dayOfWeek: number,
  hour: number,
): { label: string; cents: number } {
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  if (isWeekend) return { label: "Weekend", cents: roundTo(basePriceCents * 1.2, 500) };
  if (hour >= PEAK_START_HOUR) return { label: "Peak", cents: roundTo(basePriceCents * 1.3, 500) };
  return { label: "Off-peak", cents: basePriceCents };
}

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

async function reset() {
  console.log("Clearing existing seed data...");
  await db.delete(payments);
  await db.delete(bookings);
  await db.delete(pricingRules);
  await db.delete(openingHours);
  await db.delete(courts);
  await db.delete(clubs);
  await db.delete(sports);
  await db.delete(users).where(like(users.email, `%@${SEED_EMAIL_DOMAIN}`));
}

async function seed() {
  await reset();

  // Sports
  await db
    .insert(sports)
    .values(SPORTS.map((sport, index) => ({ id: sport.id, name: sport.name, sortOrder: index })));

  // Users: a few club admins + players
  const adminRows = await db
    .insert(users)
    .values(
      Array.from({ length: 5 }, (_, i) => ({
        name: faker.person.fullName(),
        email: `admin${i + 1}@${SEED_EMAIL_DOMAIN}`,
        role: "club_admin" as const,
        emailVerified: new Date(),
      })),
    )
    .returning({ id: users.id });

  const playerRows = await db
    .insert(users)
    .values(
      Array.from({ length: 40 }, (_, i) => ({
        name: faker.person.fullName(),
        email: `player${i + 1}@${SEED_EMAIL_DOMAIN}`,
        image: faker.image.avatar(),
        emailVerified: new Date(),
      })),
    )
    .returning({ id: users.id });

  let prefixIndex = 0;
  const totals = { clubs: 0, courts: 0, bookings: 0 };

  for (const city of CITIES) {
    for (let i = 0; i < city.clubCount; i++) {
      const prefix = NAME_PREFIXES[prefixIndex++ % NAME_PREFIXES.length] ?? "Court";
      const name = `${prefix} ${faker.helpers.arrayElement(NAME_SUFFIXES)}`;
      const slug = slugify(`${name}-${city.name}`);
      const offeredSports = faker.helpers.arrayElements(SPORTS, { min: 1, max: 3 });
      const weeklyHours = makeWeeklyHours();

      const [club] = await db
        .insert(clubs)
        .values({
          slug,
          name,
          description: faker.lorem.paragraphs(2),
          city: city.name,
          address: faker.location.streetAddress(),
          latitude: city.lat + faker.number.float({ min: -0.04, max: 0.04, fractionDigits: 5 }),
          longitude: city.lng + faker.number.float({ min: -0.05, max: 0.05, fractionDigits: 5 }),
          timezone: TIMEZONE,
          phone: faker.phone.number(),
          email: `contact@${slug}.example.com`,
          imageUrl: `https://picsum.photos/seed/courtbook-${slug}/1200/800`,
          galleryUrls: Array.from(
            { length: 4 },
            (_, n) => `https://picsum.photos/seed/courtbook-${slug}-${n}/1200/800`,
          ),
          amenities: faker.helpers.arrayElements(AMENITIES, { min: 3, max: 7 }),
          ratingAvg: faker.number.float({ min: 3.8, max: 5, fractionDigits: 1 }),
          ratingCount: faker.number.int({ min: 8, max: 320 }),
          ownerId: faker.helpers.arrayElement(adminRows).id,
        })
        .returning({ id: clubs.id });
      if (!club) throw new Error(`Failed to insert club ${name}`);
      totals.clubs++;

      // Opening hours
      await db.insert(openingHours).values(
        weeklyHours.map((day) => ({
          clubId: club.id,
          dayOfWeek: day.dayOfWeek,
          opensAt: hhmm(day.opens),
          closesAt: hhmm(day.closes),
        })),
      );

      // Courts + pricing per sport (each club gets a small price variance)
      const priceFactor = faker.number.float({ min: 0.85, max: 1.25 });
      const clubCourts: { id: string; slotMinutes: number; basePriceCents: number }[] = [];

      for (const sport of offeredSports) {
        const basePriceCents = roundTo(sport.basePriceCents * priceFactor, 500);
        const courtCount = faker.number.int({ min: 1, max: 3 });
        const isIndoorClub = sport.id !== "tennis" || faker.datatype.boolean({ probability: 0.3 });

        const insertedCourts = await db
          .insert(courts)
          .values(
            Array.from({ length: courtCount }, (_, n) => ({
              clubId: club.id,
              sportId: sport.id,
              name: `${sport.name} ${n + 1}`,
              surface: faker.helpers.arrayElement(sport.surfaces),
              isIndoor: isIndoorClub,
              slotMinutes: sport.slotMinutes,
            })),
          )
          .returning({ id: courts.id, slotMinutes: courts.slotMinutes });

        insertedCourts.forEach((court) => clubCourts.push({ ...court, basePriceCents }));
        totals.courts += insertedCourts.length;

        const weekdays = weeklyHours.filter((d) => d.dayOfWeek >= 1 && d.dayOfWeek <= 5);
        const weekendDays = weeklyHours.filter((d) => d.dayOfWeek === 0 || d.dayOfWeek === 6);
        const weekdayOpen = weekdays[0]?.opens ?? 7;
        const weekdayClose = weekdays[0]?.closes ?? 23;

        await db.insert(pricingRules).values([
          {
            clubId: club.id,
            sportId: sport.id,
            label: "Off-peak",
            daysOfWeek: weekdays.map((d) => d.dayOfWeek),
            startTime: hhmm(weekdayOpen),
            endTime: hhmm(PEAK_START_HOUR),
            pricePerHourCents: priceFor(basePriceCents, 1, weekdayOpen).cents,
          },
          {
            clubId: club.id,
            sportId: sport.id,
            label: "Peak",
            daysOfWeek: weekdays.map((d) => d.dayOfWeek),
            startTime: hhmm(PEAK_START_HOUR),
            endTime: hhmm(weekdayClose),
            pricePerHourCents: priceFor(basePriceCents, 1, PEAK_START_HOUR).cents,
          },
          {
            clubId: club.id,
            sportId: sport.id,
            label: "Weekend",
            daysOfWeek: weekendDays.map((d) => d.dayOfWeek),
            startTime: hhmm(Math.min(...weekendDays.map((d) => d.opens))),
            endTime: hhmm(Math.max(...weekendDays.map((d) => d.closes))),
            pricePerHourCents: priceFor(basePriceCents, 6, 10).cents,
          },
        ]);
      }

      // Bookings over the next two weeks (no overlaps per court)
      const taken = new Set<string>();
      const bookingValues: (typeof bookings.$inferInsert)[] = [];
      const bookingCount = faker.number.int({ min: 4, max: 12 });
      const today = new Date();

      for (let b = 0; b < bookingCount * 3 && bookingValues.length < bookingCount; b++) {
        const court = faker.helpers.arrayElement(clubCourts);
        const day = new Date(
          Date.UTC(
            today.getUTCFullYear(),
            today.getUTCMonth(),
            today.getUTCDate() + faker.number.int({ min: 0, max: BOOKING_DAYS_AHEAD }),
          ),
        );
        const hours = weeklyHours.find((d) => d.dayOfWeek === day.getUTCDay());
        if (!hours) continue; // closed that day

        const durationHours = court.slotMinutes / 60;
        const latestStart = Math.floor(hours.closes - durationHours);
        if (latestStart < hours.opens) continue;
        const startHour = faker.number.int({ min: hours.opens, max: latestStart });

        const key = `${court.id}-${day.toISOString()}-${startHour}`;
        const nextKey = `${court.id}-${day.toISOString()}-${startHour + 1}`;
        if (taken.has(key) || taken.has(nextKey)) continue;
        taken.add(key);
        if (durationHours > 1) taken.add(nextKey);

        const startsAt = zonedToUtc(day, startHour, TIMEZONE);
        const endsAt = new Date(startsAt.getTime() + court.slotMinutes * 60_000);
        const hourly = priceFor(court.basePriceCents, day.getUTCDay(), startHour).cents;
        const isCancelled = faker.datatype.boolean({ probability: 0.15 });

        bookingValues.push({
          courtId: court.id,
          userId: faker.helpers.arrayElement(playerRows).id,
          startsAt,
          endsAt,
          status: isCancelled ? "cancelled" : "confirmed",
          priceCents: roundTo(hourly * durationHours, 100),
          currency: "RON",
          cancelledAt: isCancelled ? new Date() : null,
        });
      }

      if (bookingValues.length > 0) {
        const insertedBookings = await db
          .insert(bookings)
          .values(bookingValues)
          .returning({ id: bookings.id, status: bookings.status, priceCents: bookings.priceCents });
        totals.bookings += insertedBookings.length;

        await db.insert(payments).values(
          insertedBookings.map((booking) => ({
            bookingId: booking.id,
            stripeCheckoutSessionId: `cs_test_seed_${booking.id}`,
            amountCents: booking.priceCents,
            refundedCents: booking.status === "cancelled" ? booking.priceCents : 0,
            status: booking.status === "cancelled" ? ("refunded" as const) : ("succeeded" as const),
          })),
        );
      }
    }
  }

  console.log(
    `Seeded ${SPORTS.length} sports, ${adminRows.length + playerRows.length} users, ` +
      `${totals.clubs} clubs, ${totals.courts} courts, ${totals.bookings} bookings.`,
  );
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
