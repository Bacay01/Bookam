"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { endSession, requireOwner } from "@/lib/auth";

// What an owner can do to a booking from the dashboard, and from which status.
const MOVES = {
  arrived: { from: ["CONFIRMED"], to: "COMPLETED" },
  noShow: { from: ["CONFIRMED"], to: "NO_SHOW" },
  undo: { from: ["COMPLETED", "NO_SHOW"], to: "CONFIRMED" },
} as const;

export type Move = keyof typeof MOVES;

export async function updateBooking(bookingId: string, move: Move): Promise<{ ok: boolean; error?: string }> {
  const owner = await requireOwner();
  const rule = MOVES[move];
  if (!rule) return { ok: false, error: "Unknown action." };

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  // only this owner's bookings, and only from an allowed status
  if (!booking || booking.businessId !== owner.business.id) return { ok: false, error: "Booking not found." };
  if (!(rule.from as readonly string[]).includes(booking.status)) return { ok: false, error: "This booking has already changed. Refresh the page." };
  if (move === "noShow" && booking.startsAt > new Date()) return { ok: false, error: "You can mark a no-show once the start time has passed." };

  await prisma.booking.update({ where: { id: booking.id }, data: { status: rule.to } });
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function logout() {
  await endSession();
  redirect("/owner/login");
}
