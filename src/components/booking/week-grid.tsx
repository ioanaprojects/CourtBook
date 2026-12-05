"use client";

export type SlotStatus = "free" | "taken" | "selected";

export function WeekGrid({
  days,
  times,
  status,
  onCellClick,
}: {
  days: { date: string; label: string }[];
  times: string[];
  status: (dayIndex: number, timeIndex: number) => SlotStatus;
  onCellClick: (dayIndex: number, timeIndex: number) => void;
}) {
  return (
    <div
      className="inline-grid gap-1"
      style={{ gridTemplateColumns: `80px repeat(${days.length}, 90px)` }}
    >
      <div />
      {days.map((day) => (
        <div key={day.date} className="text-center text-sm font-medium">
          {day.label}
        </div>
      ))}
      {times.map((time, timeIndex) => (
        <div key={time} className="contents">
          <div className="text-muted-foreground text-sm">{time}</div>
          {days.map((day, dayIndex) => {
            const cellStatus = status(dayIndex, timeIndex);
            return (
              <div
                key={day.date}
                onClick={() => {
                  if (cellStatus !== "taken") onCellClick(dayIndex, timeIndex);
                }}
                className={
                  cellStatus === "taken"
                    ? "bg-muted text-muted-foreground flex h-8 items-center justify-center rounded text-xs"
                    : cellStatus === "selected"
                      ? "bg-accent text-accent-foreground flex h-8 cursor-pointer items-center justify-center rounded text-xs"
                      : "bg-card border-border hover:bg-accent/50 flex h-8 cursor-pointer items-center justify-center rounded border text-xs"
                }
              >
                {cellStatus === "taken"
                  ? "Booked"
                  : cellStatus === "selected"
                    ? "Selected"
                    : "Free"}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
