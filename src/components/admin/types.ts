export type DraftOpeningHours = {
  dayOfWeek: number;
  isOpen: boolean;
  opensAt: string;
  closesAt: string;
};

export type DraftPricingRule = {
  id: string;
  label: string;
  sportId: string | null;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  pricePerHourCents: number;
};

export const SPORT_OPTIONS = [
  { id: "tennis", name: "Tennis" },
  { id: "padel", name: "Padel" },
  { id: "table-tennis", name: "Table tennis" },
  { id: "badminton", name: "Badminton" },
  { id: "squash", name: "Squash" },
];

export const DAY_OPTIONS = [
  { dayOfWeek: 1, short: "Mon", long: "Monday" },
  { dayOfWeek: 2, short: "Tue", long: "Tuesday" },
  { dayOfWeek: 3, short: "Wed", long: "Wednesday" },
  { dayOfWeek: 4, short: "Thu", long: "Thursday" },
  { dayOfWeek: 5, short: "Fri", long: "Friday" },
  { dayOfWeek: 6, short: "Sat", long: "Saturday" },
  { dayOfWeek: 0, short: "Sun", long: "Sunday" },
];
