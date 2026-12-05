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
      currency: sql<string | null>`min(${pricingRules.currency})`,
    })
    .from(clubs)
    .leftJoin(pricingRules, eq(pricingRules.clubId, clubs.id))
    .where(eq(clubs.isPublished, true))
    .groupBy(clubs.id)
    .orderBy(asc(clubs.name));

  return rows;
}
