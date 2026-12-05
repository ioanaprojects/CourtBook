"use client";

import { useState } from "react";

import { PricingRulesEditor } from "@/components/admin/pricing-rules-editor";
import {
  DAY_OPTIONS,
  SPORT_OPTIONS,
  type DraftOpeningHours,
  type DraftPricingRule,
} from "@/components/admin/types";

const PREVIEW_TIMES = ["09:00", "14:00", "20:00"];

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toFixed(0)} ${currency}`;
}

export function HoursPricingEditor({
  initialHours,
  initialRules,
  currency,
}: {
  initialHours: DraftOpeningHours[];
  initialRules: DraftPricingRule[];
  currency: string;
}) {
  const [hours, setHours] = useState(initialHours);
  const [rules, setRules] = useState(initialRules);
  const [previewSportId, setPreviewSportId] = useState(SPORT_OPTIONS[0]?.id ?? "");
  const [previewDay, setPreviewDay] = useState(1);

  function updateHours(dayOfWeek: number, patch: Partial<DraftOpeningHours>) {
    setHours((current) =>
      current.map((row) => (row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row)),
    );
  }

  function candidateRules(time: string) {
    return rules.filter(
      (rule) =>
        (rule.sportId === null || rule.sportId === previewSportId) &&
        rule.daysOfWeek.includes(previewDay) &&
        time >= rule.startTime &&
        time < rule.endTime,
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h2 className="mb-3 text-lg font-semibold">Weekly hours</h2>
        <div className="flex flex-col gap-2">
          {DAY_OPTIONS.map((day) => {
            const row = hours.find((entry) => entry.dayOfWeek === day.dayOfWeek);
            if (!row) return null;
            return (
              <div key={day.dayOfWeek} className="flex items-center gap-3 text-sm">
                <label className="flex w-32 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={row.isOpen}
                    onChange={(event) =>
                      updateHours(day.dayOfWeek, { isOpen: event.target.checked })
                    }
                  />
                  {day.long}
                </label>
                <input
                  type="time"
                  aria-label={`${day.long} opens at`}
                  value={row.opensAt}
                  disabled={!row.isOpen}
                  onChange={(event) => updateHours(day.dayOfWeek, { opensAt: event.target.value })}
                  className="border-border h-8 rounded-md border px-2 disabled:opacity-50"
                />
                <span className="text-muted-foreground">to</span>
                <input
                  type="time"
                  aria-label={`${day.long} closes at`}
                  value={row.closesAt}
                  disabled={!row.isOpen}
                  onChange={(event) => updateHours(day.dayOfWeek, { closesAt: event.target.value })}
                  className="border-border h-8 rounded-md border px-2 disabled:opacity-50"
                />
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Pricing rules</h2>
        <PricingRulesEditor rules={rules} currency={currency} onChange={setRules} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Preview</h2>
        <div className="mb-4 flex gap-3 text-sm">
          <label className="flex flex-col gap-1">
            Sport
            <select
              value={previewSportId}
              onChange={(event) => setPreviewSportId(event.target.value)}
              className="border-border h-8 rounded-md border px-2"
            >
              {SPORT_OPTIONS.map((sport) => (
                <option key={sport.id} value={sport.id}>
                  {sport.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            Day
            <select
              value={previewDay}
              onChange={(event) => setPreviewDay(Number(event.target.value))}
              className="border-border h-8 rounded-md border px-2"
            >
              {DAY_OPTIONS.map((day) => (
                <option key={day.dayOfWeek} value={day.dayOfWeek}>
                  {day.long}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ul className="flex flex-col gap-1.5 text-sm">
          {PREVIEW_TIMES.map((time) => {
            const candidates = candidateRules(time);
            return (
              <li key={time} className="flex gap-3">
                <span className="text-muted-foreground w-12">{time}</span>
                <span>
                  {candidates.length === 0
                    ? "No rule"
                    : candidates
                        .map(
                          (rule) =>
                            `${rule.label} · ${formatPrice(rule.pricePerHourCents, currency)}`,
                        )
                        .join(", ")}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
