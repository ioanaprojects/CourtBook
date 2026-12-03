# CourtBook

Booking app for sports clubs (tennis, padel, table tennis, badminton, squash). Players find a club, pick a free slot and pay online; clubs manage courts, prices and bookings from an admin panel.

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS + shadcn/ui · Postgres on Neon + Drizzle ORM · Vercel · Stripe · Resend · Mapbox

## Getting started

```bash
nvm use                 # Node 22
npm install
cp .env.example .env.local   # then fill in DATABASE_URL
npm run db:migrate
npm run db:seed
npm run dev
```

## Scripts

| Script                    | What it does                                     |
| ------------------------- | ------------------------------------------------ |
| `dev` / `build` / `start` | Next.js                                          |
| `lint`                    | ESLint (flat config, next/core-web-vitals + TS)  |
| `typecheck`               | `next typegen` + `tsc --noEmit`                  |
| `test`                    | Vitest                                           |
| `format` / `format:check` | Prettier (+ Tailwind class sorting)              |
| `db:generate`             | Create a SQL migration from `src/db/schema.ts`   |
| `db:migrate`              | Apply migrations to the database in `.env.local` |
| `db:studio`               | Drizzle Studio                                   |
| `db:seed`                 | Reset and seed demo data (dev only)              |

## Environment

Env vars are validated with zod in `src/env.ts`; a missing or malformed value fails the build. Set `SKIP_ENV_VALIDATION=1` to bypass (CI does this because it doesn't build).

## Data model

```mermaid
erDiagram
  USERS ||--o{ ACCOUNTS : has
  USERS ||--o{ SESSIONS : has
  USERS ||--o{ BOOKINGS : makes
  USERS ||--o{ CLUBS : owns
  CLUBS ||--o{ COURTS : has
  CLUBS ||--o{ OPENING_HOURS : has
  CLUBS ||--o{ PRICING_RULES : has
  SPORTS ||--o{ COURTS : "played on"
  SPORTS ||--o{ PRICING_RULES : "priced by"
  COURTS ||--o{ BOOKINGS : "booked as"
  BOOKINGS ||--o{ PAYMENTS : "paid by"

  USERS {
    text id PK
    text email UK
    user_role role
  }
  CLUBS {
    uuid id PK
    text slug UK
    text city
    text timezone
    text owner_id FK
  }
  COURTS {
    uuid id PK
    uuid club_id FK
    text sport_id FK
    smallint slot_minutes
  }
  OPENING_HOURS {
    uuid id PK
    uuid club_id FK
    smallint day_of_week
    time opens_at
    time closes_at
  }
  PRICING_RULES {
    uuid id PK
    uuid club_id FK
    smallint_array days_of_week
    time start_time
    time end_time
    int price_per_hour_cents
  }
  BOOKINGS {
    uuid id PK
    uuid court_id FK
    text user_id FK
    timestamptz starts_at
    timestamptz ends_at
    booking_status status
  }
  PAYMENTS {
    uuid id PK
    uuid booking_id FK
    text stripe_checkout_session_id UK
    payment_status status
  }
```

Notes:

- All timestamps are stored in UTC (`timestamptz`); each club has an IANA `timezone` used for display.
- `opening_hours` has one row per open day (`0` = Sunday … `6` = Saturday). No row = closed.
- Prices are stored in cents (`RON` by default).
- The overlap guard for bookings (`EXCLUDE USING gist`) comes with IOA-35.
