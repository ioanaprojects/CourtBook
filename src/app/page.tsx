import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">CourtBook</h1>
      <p className="text-muted-foreground max-w-md">
        Find a court, pick a slot and play. The real home page lands in IOA-23.
      </p>
      <Button>Find a court</Button>
    </main>
  );
}
