import { WeekGridDemo } from "@/components/booking/week-grid-demo";

export default function BookingPage() {
  return (
    <main className="mx-auto max-w-[1200px] px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Court 1 · this week</h1>
      <WeekGridDemo />
    </main>
  );
}
