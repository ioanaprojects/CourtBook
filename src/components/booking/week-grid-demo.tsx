"use client";

import { useState } from "react";

import { WeekGrid, type SlotStatus } from "@/components/booking/week-grid";

const DAYS = [
  { date: "2026-06-15", label: "Mon 15" },
  { date: "2026-06-16", label: "Tue 16" },
  { date: "2026-06-17", label: "Wed 17" },
  { date: "2026-06-18", label: "Thu 18" },
  { date: "2026-06-19", label: "Fri 19" },
  { date: "2026-06-20", label: "Sat 20" },
  { date: "2026-06-21", label: "Sun 21" },
];

const TIMES = ["09:00", "10:00", "11:00", "12:00", "17:00", "18:00", "19:00", "20:00"];

const TAKEN = new Set(["0-1", "1-4", "1-5", "3-6", "5-0", "5-1"]);

export function WeekGridDemo() {
  const [selected, setSelected] = useState<string | null>(null);

  function status(dayIndex: number, timeIndex: number): SlotStatus {
    const key = `${dayIndex}-${timeIndex}`;
    if (TAKEN.has(key)) return "taken";
    return key === selected ? "selected" : "free";
  }

  return (
    <WeekGrid
      days={DAYS}
      times={TIMES}
      status={status}
      onCellClick={(dayIndex, timeIndex) => setSelected(`${dayIndex}-${timeIndex}`)}
    />
  );
}
