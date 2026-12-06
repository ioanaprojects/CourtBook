import { SlotPicker } from "@/components/booking/slot-picker";
import { getCourtDay, listBookableCourts, listPlayers } from "@/db/queries/availability";

export const dynamic = "force-dynamic";

function single(value: string | string[] | undefined): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function formatTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).format(
    date,
  );
}

export default async function BookingPage({ searchParams }: PageProps<"/booking">) {
  const params = await searchParams;
  const [courtOptions, players] = await Promise.all([listBookableCourts(), listPlayers()]);

  const courtId = single(params.court) ?? courtOptions[0]?.id ?? null;
  const userId = single(params.player) ?? players[0]?.id ?? null;
  const day = courtId ? await getCourtDay(courtId, single(params.date)) : null;

  return (
    <main className="mx-auto max-w-[960px] px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Book a court</h1>

      <form className="mb-8 flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          Court
          <select
            name="court"
            defaultValue={courtId ?? undefined}
            className="border-border h-8 rounded-md border px-2"
          >
            {courtOptions.map((court) => (
              <option key={court.id} value={court.id}>
                {court.clubName} · {court.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Date
          <input
            type="date"
            name="date"
            defaultValue={day?.date}
            className="border-border h-8 rounded-md border px-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          Booking as
          <select
            name="player"
            defaultValue={userId ?? undefined}
            className="border-border h-8 rounded-md border px-2"
          >
            {players.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="border-border h-8 rounded-md border px-3">
          Show
        </button>
      </form>

      {!day || !userId ? (
        <p className="text-muted-foreground">No court to show.</p>
      ) : (
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-3 text-lg font-semibold">
              {day.court.clubName} · {day.court.name} · {day.date}
            </h2>
            <SlotPicker
              key={`${day.court.id}-${day.date}-${userId}`}
              courtId={day.court.id}
              userId={userId}
              date={day.date}
              slots={day.slots}
            />
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold">Bookings on this day</h2>
            {day.bookings.length === 0 ? (
              <p className="text-muted-foreground text-sm">No bookings yet.</p>
            ) : (
              <table className="text-sm">
                <thead className="text-muted-foreground text-left">
                  <tr>
                    <th className="pr-6 font-medium">Time</th>
                    <th className="pr-6 font-medium">Player</th>
                    <th className="font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {day.bookings.map((booking) => (
                    <tr key={booking.id}>
                      <td className="pr-6">
                        {formatTime(booking.startsAt, day.court.timezone)}–
                        {formatTime(booking.endsAt, day.court.timezone)}
                      </td>
                      <td className="pr-6">{booking.playerName ?? "Unknown"}</td>
                      <td>{booking.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
