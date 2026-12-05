import { HoursPricingEditor } from "@/components/admin/hours-pricing-editor";
import type { DraftOpeningHours, DraftPricingRule } from "@/components/admin/types";

const DEMO_HOURS: DraftOpeningHours[] = [
  { dayOfWeek: 1, isOpen: true, opensAt: "08:00", closesAt: "22:00" },
  { dayOfWeek: 2, isOpen: true, opensAt: "08:00", closesAt: "22:00" },
  { dayOfWeek: 3, isOpen: true, opensAt: "08:00", closesAt: "22:00" },
  { dayOfWeek: 4, isOpen: true, opensAt: "08:00", closesAt: "22:00" },
  { dayOfWeek: 5, isOpen: true, opensAt: "08:00", closesAt: "22:00" },
  { dayOfWeek: 6, isOpen: true, opensAt: "09:00", closesAt: "20:00" },
  { dayOfWeek: 0, isOpen: false, opensAt: "09:00", closesAt: "20:00" },
];

const DEMO_RULES: DraftPricingRule[] = [
  {
    id: "off-peak",
    label: "Off-peak",
    sportId: "tennis",
    daysOfWeek: [1, 2],
    startTime: "08:00",
    endTime: "17:00",
    pricePerHourCents: 8000,
  },
  {
    id: "weekday-evening",
    label: "Weekday evening",
    sportId: null,
    daysOfWeek: [1, 2],
    startTime: "17:00",
    endTime: "22:00",
    pricePerHourCents: 11000,
  },
];

export default async function HoursPricingPage({
  params,
}: PageProps<"/admin/clubs/[clubId]/hours-pricing">) {
  const { clubId } = await params;

  return (
    <main className="mx-auto max-w-[960px] px-6 py-8">
      <h1 className="mb-1 text-2xl font-semibold">Hours &amp; pricing</h1>
      <p className="text-muted-foreground mb-8 text-sm">Club {clubId}</p>
      <HoursPricingEditor initialHours={DEMO_HOURS} initialRules={DEMO_RULES} currency="RON" />
    </main>
  );
}
