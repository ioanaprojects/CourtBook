export function ClubCardSkeleton() {
  return (
    <div className="bg-card border-border flex flex-col gap-3 rounded-lg border p-3">
      <div className="bg-muted h-[140px] w-full animate-pulse rounded-md" />
      <div className="bg-muted h-5 w-2/3 animate-pulse rounded" />
      <div className="bg-muted h-5 w-1/3 animate-pulse rounded" />
      <div className="bg-muted h-5 w-1/2 animate-pulse rounded" />
    </div>
  );
}
