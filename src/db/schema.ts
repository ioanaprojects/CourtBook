import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const userRole = pgEnum("user_role", ["player", "club_admin"]);

export const bookingStatus = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled",
  "expired",
]);

export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "succeeded",
  "failed",
  "refunded",
  "partially_refunded",
]);

export const courtSurface = pgEnum("court_surface", [
  "clay",
  "hard",
  "grass",
  "artificial_grass",
  "synthetic",
  "wood",
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// ---------------------------------------------------------------------------
// Auth.js tables (shape required by @auth/drizzle-adapter, wired up in IOA-11)
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("email_verified", { mode: "date", withTimezone: true }),
  image: text("image"),
  role: userRole("role").notNull().default("player"),
  ...timestamps,
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<"oauth" | "oidc" | "email" | "webauthn">().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

// ---------------------------------------------------------------------------
// Catalog: sports, clubs, courts
// ---------------------------------------------------------------------------

export const sports = pgTable("sports", {
  /** Stable slug, e.g. "tennis", "padel". */
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  sortOrder: smallint("sort_order").notNull().default(0),
});

export const clubs = pgTable(
  "clubs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    city: text("city").notNull(),
    address: text("address").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    /** IANA timezone; bookings are stored in UTC and shown in this zone. */
    timezone: text("timezone").notNull().default("Europe/Bucharest"),
    phone: text("phone"),
    email: text("email"),
    imageUrl: text("image_url").notNull(),
    galleryUrls: text("gallery_urls")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    amenities: text("amenities")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    ratingAvg: real("rating_avg").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    ownerId: text("owner_id").references(() => users.id, { onDelete: "set null" }),
    isPublished: boolean("is_published").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    index("clubs_city_idx").on(t.city),
    index("clubs_owner_idx").on(t.ownerId),
    check("clubs_rating_range", sql`${t.ratingAvg} >= 0 AND ${t.ratingAvg} <= 5`),
  ],
);

export const courts = pgTable(
  "courts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clubId: uuid("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    sportId: text("sport_id")
      .notNull()
      .references(() => sports.id),
    name: text("name").notNull(),
    surface: courtSurface("surface"),
    isIndoor: boolean("is_indoor").notNull().default(false),
    /** Length of one bookable slot, in minutes. */
    slotMinutes: smallint("slot_minutes").notNull().default(60),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    index("courts_club_idx").on(t.clubId),
    index("courts_sport_idx").on(t.sportId),
    check("courts_slot_minutes", sql`${t.slotMinutes} IN (30, 60, 90, 120)`),
  ],
);

/**
 * One row per open day. A missing day means the club is closed that day.
 * dayOfWeek follows JS Date#getDay(): 0 = Sunday ... 6 = Saturday.
 */
export const openingHours = pgTable(
  "opening_hours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clubId: uuid("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    dayOfWeek: smallint("day_of_week").notNull(),
    opensAt: time("opens_at").notNull(),
    closesAt: time("closes_at").notNull(),
  },
  (t) => [
    uniqueIndex("opening_hours_club_day_idx").on(t.clubId, t.dayOfWeek),
    check("opening_hours_day_range", sql`${t.dayOfWeek} BETWEEN 0 AND 6`),
    check("opening_hours_order", sql`${t.closesAt} > ${t.opensAt}`),
  ],
);

/**
 * Hourly price for a time window on given days. sportId = null applies to all
 * sports at the club. Overlapping rules are prevented in the admin editor (IOA-50).
 */
export const pricingRules = pgTable(
  "pricing_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clubId: uuid("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    sportId: text("sport_id").references(() => sports.id),
    label: text("label").notNull(),
    daysOfWeek: smallint("days_of_week").array().notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    pricePerHourCents: integer("price_per_hour_cents").notNull(),
    currency: text("currency").notNull().default("RON"),
    ...timestamps,
  },
  (t) => [
    index("pricing_rules_club_idx").on(t.clubId),
    check("pricing_rules_price_positive", sql`${t.pricePerHourCents} >= 0`),
    check("pricing_rules_order", sql`${t.endTime} > ${t.startTime}`),
  ],
);

// ---------------------------------------------------------------------------
// Bookings & payments
// ---------------------------------------------------------------------------

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courtId: uuid("court_id")
      .notNull()
      .references(() => courts.id, { onDelete: "restrict" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: bookingStatus("status").notNull().default("pending"),
    priceCents: integer("price_cents").notNull(),
    currency: text("currency").notNull().default("RON"),
    /** Set while status = pending; the slot is released after this. */
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("bookings_court_starts_idx").on(t.courtId, t.startsAt),
    index("bookings_user_idx").on(t.userId),
    index("bookings_status_idx").on(t.status),
    check("bookings_time_order", sql`${t.endsAt} > ${t.startsAt}`),
    // The overlap guard (EXCLUDE USING gist) is added in IOA-35.
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    stripeCheckoutSessionId: text("stripe_checkout_session_id").unique(),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    amountCents: integer("amount_cents").notNull(),
    refundedCents: integer("refunded_cents").notNull().default(0),
    currency: text("currency").notNull().default("RON"),
    status: paymentStatus("status").notNull().default("pending"),
    ...timestamps,
  },
  (t) => [index("payments_booking_idx").on(t.bookingId)],
);

// ---------------------------------------------------------------------------
// Relations (for db.query.*)
// ---------------------------------------------------------------------------

export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(bookings),
  ownedClubs: many(clubs),
}));

export const sportsRelations = relations(sports, ({ many }) => ({
  courts: many(courts),
}));

export const clubsRelations = relations(clubs, ({ one, many }) => ({
  owner: one(users, { fields: [clubs.ownerId], references: [users.id] }),
  courts: many(courts),
  openingHours: many(openingHours),
  pricingRules: many(pricingRules),
}));

export const courtsRelations = relations(courts, ({ one, many }) => ({
  club: one(clubs, { fields: [courts.clubId], references: [clubs.id] }),
  sport: one(sports, { fields: [courts.sportId], references: [sports.id] }),
  bookings: many(bookings),
}));

export const openingHoursRelations = relations(openingHours, ({ one }) => ({
  club: one(clubs, { fields: [openingHours.clubId], references: [clubs.id] }),
}));

export const pricingRulesRelations = relations(pricingRules, ({ one }) => ({
  club: one(clubs, { fields: [pricingRules.clubId], references: [clubs.id] }),
  sport: one(sports, { fields: [pricingRules.sportId], references: [sports.id] }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  court: one(courts, { fields: [bookings.courtId], references: [courts.id] }),
  user: one(users, { fields: [bookings.userId], references: [users.id] }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, { fields: [payments.bookingId], references: [bookings.id] }),
}));

// ---------------------------------------------------------------------------
// Inferred types
// ---------------------------------------------------------------------------

export type User = typeof users.$inferSelect;
export type Sport = typeof sports.$inferSelect;
export type Club = typeof clubs.$inferSelect;
export type Court = typeof courts.$inferSelect;
export type OpeningHours = typeof openingHours.$inferSelect;
export type PricingRule = typeof pricingRules.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Payment = typeof payments.$inferSelect;
