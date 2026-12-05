import { asc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { clubs, pricingRules } from "@/db/schema";

export type ClubCardData = {
  id: string;
  slug: string;
  name: string;
  city: string;
  imageUrl: string;
  ratingAvg: number;
  ratingCount: number;
  startingPriceCents: number | null;
  currency: string | null;
};

/**
 * One row per published club, with the cheapest hourly rate across all of its
 * pricing rules (any sport, any time window) in a single query — a club can
 * have a dozen pricing rules, and this page lists every club, so fetching
 * price per card would mean one extra round trip per card.
 */
export async function getClubCards(): Promise<ClubCardData[]> {
  const rows = await db
    .select({
      id: clubs.id,
      slug: clubs.slug,
      name: clubs.name,
      city: clubs.city,
      imageUrl: clubs.imageUrl,
      ratingAvg: clubs.ratingAvg,
      ratingCount: clubs.ratingCount,
      startingPriceCents: sql<number | null>`min(${pricingRules.pricePerHourCents})`,
      // All of a club's rules share one currency in practice (the column defaults
      // to "RON"); min() on text just needs *a* value tied to the same group.
      currency: sql<string | null>`min(${pricingRules.currency})`,
    })
    .from(clubs)
    .leftJoin(pricingRules, eq(pricingRules.clubId, clubs.id))
    .where(eq(clubs.isPublished, true))
    .groupBy(clubs.id)
    .orderBy(asc(clubs.name));

  return rows;
}
