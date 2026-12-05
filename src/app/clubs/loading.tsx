import { ClubCardSkeleton } from "@/components/clubs/club-card-skeleton";

export default function ClubsLoading() {
  return (
    <main className="mx-auto max-w-[1200px] px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Clubs</h1>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <ClubCardSkeleton key={i} />
        ))}
      </div>
    </main>
  );
}
