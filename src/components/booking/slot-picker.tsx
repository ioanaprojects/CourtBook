"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { DaySlot } from "@/lib/slot-grid";
import { cn } from "@/lib/utils";

export function SlotPicker({
  courtId,
  userId,
  date,
  slots,
}: {
  courtId: string;
  userId: string;
  date: string;
  slots: DaySlot[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function book(time: string) {
    setPending(time);
    setMessage(null);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courtId, userId, date, time }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (response.ok) {
        setMessage({ tone: "ok", text: `Booked ${time}. Your slot is held for 10 minutes.` });
      } else {
        setMessage({ tone: "error", text: data.error ?? "Something went wrong." });
      }
    } catch {
      setMessage({ tone: "error", text: "Something went wrong." });
    } finally {
      setPending(null);
      router.refresh();
    }
  }

  if (slots.length === 0) {
    return <p className="text-muted-foreground text-sm">The club is closed on this day.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {slots.map((slot) => (
          <button
            key={slot.time}
            type="button"
            disabled={slot.status === "taken" || pending !== null}
            onClick={() => book(slot.time)}
            className={cn(
              "h-9 w-20 rounded-md border text-sm",
              slot.status === "taken"
                ? "bg-muted text-muted-foreground border-transparent"
                : "border-border hover:bg-accent/50",
              pending === slot.time && "opacity-60",
            )}
          >
            {slot.time}
          </button>
        ))}
      </div>
      {message && (
        <p
          role="status"
          className={cn("text-sm", message.tone === "ok" ? "text-foreground" : "text-destructive")}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
