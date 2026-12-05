"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSlots, toInstant } from "@/lib/slots";

const schema = z.object({
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  minutes: z.number().int().min(0).max(1439),
  name: z.string().trim().min(2, "Enter your name"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number"),
  email: z.union([z.literal(""), z.email("Enter a valid email")]).optional(),
  note: z.string().max(300).optional(),
});

export type BookingInput = z.input<typeof schema>;
export type BookingResult = { ok: true; reference: string } | { ok: false; error: string };

export async function createBooking(input: BookingInput): Promise<BookingResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const d = parsed.data;

  // re-check on the server — someone may have grabbed the slot meanwhile
  const slots = await getSlots(d.serviceId, d.date);
  const slot = slots?.find((s) => s.minutes === d.minutes);
  if (!slot?.available) return { ok: false, error: "That time was just taken — please pick another." };

  const service = await prisma.service.findUniqueOrThrow({
    where: { id: d.serviceId },
    include: { business: true },
  });
  const startsAt = toInstant(d.date, d.minutes);

  const booking = await prisma.booking.create({
    data: {
      reference: "BKM-" + crypto.randomUUID().slice(0, 6).toUpperCase(),
      businessId: service.businessId,
      serviceId: service.id,
      customerName: d.name,
      customerPhone: d.phone,
      customerEmail: d.email || null,
      note: d.note || null,
      startsAt,
      endsAt: new Date(startsAt.getTime() + service.durationMins * 60_000),
      depositAmount: Math.round((service.price * service.business.depositPercent) / 100),
    },
  });

  return { ok: true, reference: booking.reference };
}
