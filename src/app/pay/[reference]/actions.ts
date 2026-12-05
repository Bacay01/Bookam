"use server";

// Simulated payment gateway. To go live, replace the body of payDeposit with a
// Paystack transaction initialise + webhook that does the same status update.
import { prisma } from "@/lib/prisma";
import { HOLD_MINUTES } from "@/lib/slots";

export type PayResult = { ok: true } | { ok: false; error: string };

export async function payDeposit(reference: string): Promise<PayResult> {
  const b = await prisma.booking.findUnique({ where: { reference } });
  if (!b) return { ok: false, error: "Booking not found." };
  if (b.status === "CONFIRMED") return { ok: true };
  if (b.status !== "PENDING") return { ok: false, error: "This booking can no longer be paid." };

  // hold ran out? only allow payment if the slot is still free
  const holdStart = new Date(Date.now() - HOLD_MINUTES * 60_000);
  if (b.createdAt < holdStart) {
    const [clashes, staff] = await Promise.all([
      prisma.booking.count({
        where: {
          businessId: b.businessId,
          id: { not: b.id },
          startsAt: { lt: b.endsAt },
          endsAt: { gt: b.startsAt },
          OR: [{ status: { in: ["CONFIRMED", "COMPLETED"] } }, { status: "PENDING", createdAt: { gt: holdStart } }],
        },
      }),
      prisma.staff.count({ where: { businessId: b.businessId } }),
    ]);
    if (clashes >= Math.max(1, staff)) {
      await prisma.booking.update({ where: { id: b.id }, data: { status: "CANCELLED" } });
      return { ok: false, error: "Your hold expired and someone else took this slot. Please pick another time." };
    }
  }

  await new Promise((r) => setTimeout(r, 1500)); // feels like a real gateway

  await prisma.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED", paidAt: new Date() } });
  return { ok: true };
}
