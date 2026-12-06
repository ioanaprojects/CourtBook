export type PricingRuleLike = {
  id?: string;
  sportId: string | null;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
};

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

function sportsOverlap(a: string | null, b: string | null): boolean {
  if (a === null || b === null) return true;
  return a === b;
}

function daysOverlap(a: number[], b: number[]): boolean {
  return a.some((day) => b.includes(day));
}

function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const aStartMin = toMinutes(aStart);
  const aEndMin = toMinutes(aEnd);
  const bStartMin = toMinutes(bStart);
  const bEndMin = toMinutes(bEnd);
  return aStartMin < bEndMin && bStartMin < aEndMin;
}

export function rulesConflict(a: PricingRuleLike, b: PricingRuleLike): boolean {
  if (!sportsOverlap(a.sportId, b.sportId)) return false;
  if (!daysOverlap(a.daysOfWeek, b.daysOfWeek)) return false;
  return timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime);
}

export function findConflict<T extends PricingRuleLike>(candidate: T, existing: T[]): T | null {
  return (
    existing.find((rule) => rule.id !== candidate.id && rulesConflict(candidate, rule)) ?? null
  );
}

export function resolveActiveRule<T extends PricingRuleLike>(
  query: { dayOfWeek: number; time: string; sportId: string },
  rules: T[],
): T | null {
  const queryMinutes = toMinutes(query.time);

  const matching = rules.filter((rule) => {
    if (rule.sportId !== null && rule.sportId !== query.sportId) return false;
    if (!rule.daysOfWeek.includes(query.dayOfWeek)) return false;
    return queryMinutes >= toMinutes(rule.startTime) && queryMinutes < toMinutes(rule.endTime);
  });

  if (matching.length === 0) return null;
  return matching.find((rule) => rule.sportId !== null) ?? matching[0] ?? null;
}
