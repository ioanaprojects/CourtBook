import { z } from "zod";

import { createBooking } from "@/server/bookings";

const bodySchema = z.object({
  courtId: z.uuid(),
  userId: z.string().min(1),
  date: z.iso.date(),
  time: z.string().regex(/^\d{2}:\d{2}$/),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid booking request." }, { status: 400 });
  }

  const result = await createBooking(parsed.data);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 409 });
  }

  return Response.json({ booking: result.booking }, { status: 201 });
}
