import { ClubCard } from "@/components/clubs/club-card";
import { getClubCards } from "@/db/queries/clubs";

// Club list changes whenever an admin edits a club or its pricing, so this
// is never safe to prerender once and reuse.
export const dynamic = "force-dynamic";

export default async function ClubsPage() {
  const clubs = await getClubCards();

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Clubs</h1>
      {clubs.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-24 text-center">
          <p className="text-lg font-medium">No clubs match</p>
          <p className="text-muted-foreground">Try another date or remove a filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {clubs.map((club) => (
            <ClubCard key={club.id} club={club} />
          ))}
        </div>
      )}
    </main>
  );
}
