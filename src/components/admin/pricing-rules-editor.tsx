"use client";

import { Button } from "@/components/ui/button";
import { DAY_OPTIONS, SPORT_OPTIONS, type DraftPricingRule } from "@/components/admin/types";
import { cn } from "@/lib/utils";

export function PricingRulesEditor({
  rules,
  currency,
  onChange,
}: {
  rules: DraftPricingRule[];
  currency: string;
  onChange: (rules: DraftPricingRule[]) => void;
}) {
  function updateRule(id: string, patch: Partial<DraftPricingRule>) {
    onChange(rules.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)));
  }

  function toggleDay(rule: DraftPricingRule, dayOfWeek: number) {
    const daysOfWeek = rule.daysOfWeek.includes(dayOfWeek)
      ? rule.daysOfWeek.filter((day) => day !== dayOfWeek)
      : [...rule.daysOfWeek, dayOfWeek];
    updateRule(rule.id, { daysOfWeek });
  }

  function addRule() {
    onChange([
      ...rules,
      {
        id: crypto.randomUUID(),
        label: "New rule",
        sportId: null,
        daysOfWeek: [],
        startTime: "08:00",
        endTime: "12:00",
        pricePerHourCents: 0,
      },
    ]);
  }

  return (
    <div className="flex flex-col gap-3">
      {rules.map((rule) => (
        <div key={rule.id} className="border-border flex flex-col gap-3 rounded-lg border p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm">
              Label
              <input
                value={rule.label}
                onChange={(event) => updateRule(rule.id, { label: event.target.value })}
                className="border-border h-8 rounded-md border px-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Sport
              <select
                value={rule.sportId ?? ""}
                onChange={(event) => updateRule(rule.id, { sportId: event.target.value || null })}
                className="border-border h-8 rounded-md border px-2"
              >
                <option value="">All sports</option>
                {SPORT_OPTIONS.map((sport) => (
                  <option key={sport.id} value={sport.id}>
                    {sport.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              From
              <input
                type="time"
                value={rule.startTime}
                onChange={(event) => updateRule(rule.id, { startTime: event.target.value })}
                className="border-border h-8 rounded-md border px-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              To
              <input
                type="time"
                value={rule.endTime}
                onChange={(event) => updateRule(rule.id, { endTime: event.target.value })}
                className="border-border h-8 rounded-md border px-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {`Price / h (${currency})`}
              <input
                type="number"
                min={0}
                value={rule.pricePerHourCents / 100}
                onChange={(event) =>
                  updateRule(rule.id, {
                    pricePerHourCents: Math.round(Number(event.target.value) * 100),
                  })
                }
                className="border-border h-8 w-24 rounded-md border px-2"
              />
            </label>
            <Button variant="ghost" onClick={() => onChange(rules.filter((r) => r.id !== rule.id))}>
              Remove
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DAY_OPTIONS.map((day) => {
              const isSelected = rule.daysOfWeek.includes(day.dayOfWeek);
              return (
                <button
                  key={day.dayOfWeek}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleDay(rule, day.dayOfWeek)}
                  className={cn(
                    "border-border h-7 rounded-md border px-2 text-xs",
                    isSelected && "bg-primary text-primary-foreground border-transparent",
                  )}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <Button variant="outline" className="self-start" onClick={addRule}>
        Add rule
      </Button>
    </div>
  );
}
