import Image from "next/image";
import { Star } from "lucide-react";

import type { ClubCardData } from "@/db/queries/clubs";

function formatPrice(cents: number | null, currency: string | null) {
  if (cents == null || currency == null) return "Price on request";
  return `from ${(cents / 100).toFixed(0)} ${currency} / h`;
}

export function ClubCard({ club }: { club: ClubCardData }) {
  return (
    <div className="bg-card border-border flex flex-col gap-2 rounded-lg border p-3">
      <div className="bg-muted relative h-[140px] w-full overflow-hidden rounded-md">
        <Image
          src={club.imageUrl}
          alt=""
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <p className="text-sm font-medium">{club.name}</p>
      <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
        <span>{club.city}</span>
        <span>·</span>
        <Star className="size-3.5" />
        <span>{club.ratingAvg.toFixed(1)}</span>
      </div>
      <p className="text-sm">{formatPrice(club.startingPriceCents, club.currency)}</p>
    </div>
  );
}
