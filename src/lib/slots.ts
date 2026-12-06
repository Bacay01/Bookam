import { prisma } from "@/lib/prisma";

const LAGOS_OFFSET_MIN = 60; // Africa/Lagos is UTC+1 all year (no DST)
const SLOT_STEP = 30;
export const HOLD_MINUTES = 15; // unpaid bookings hold a slot this long
const LEAD_MINUTES = 30; // can't book a slot starting sooner than this

const parts = (date: string) => date.split("-").map(Number) as [number, number, number];

export function lagosToday() {
  return new Date(Date.now() + LAGOS_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

/** "2026-12-06" + 630 mins → the real instant 10:30 Lagos time */
export function toInstant(date: string, minutes: number) {
  const [y, m, d] = parts(date);
  return new Date(Date.UTC(y, m - 1, d) + (minutes - LAGOS_OFFSET_MIN) * 60_000);
}

export function dayOfWeek(date: string) {
  const [y, m, d] = parts(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function upcomingDays(count = 14) {
  const [y, m, d] = parts(lagosToday());
  return Array.from({ length: count }, (_, i) => {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    return {
      date: dt.toISOString().slice(0, 10),
      dow: dt.getUTCDay(),
      weekday: dt.toLocaleDateString("en-NG", { weekday: "short", timeZone: "UTC" }),
      day: dt.getUTCDate(),
      month: dt.toLocaleDateString("en-NG", { month: "short", timeZone: "UTC" }),
    };
  });
}

export function label12(minutes: number) {
  const h = Math.floor(minutes / 60);
  const mm = String(minutes % 60).padStart(2, "0");
  return `${h % 12 || 12}:${mm} ${h >= 12 ? "PM" : "AM"}`;
}

export type Slot = { minutes: number; label: string; available: boolean };

/** All slots for a service on a date. null = service not found, [] = closed. */
export async function getSlots(serviceId: string, date: string): Promise<Slot[] | null> {
  const [service, bookings] = await Promise.all([
    prisma.service.findUnique({
      where: { id: serviceId },
      include: { business: { include: { hours: true, _count: { select: { staff: true } } } } },
    }),
    prisma.booking.findMany({
      where: {
        business: { services: { some: { id: serviceId } } },
        startsAt: { lt: toInstant(date, 24 * 60) },
        endsAt: { gt: toInstant(date, 0) },
        OR: [
          { status: { in: ["CONFIRMED", "COMPLETED"] } },
          { status: "PENDING", createdAt: { gt: new Date(Date.now() - HOLD_MINUTES * 60_000) } },
        ],
      },
      select: { startsAt: true, endsAt: true },
    }),
  ]);
  if (!service) return null;

  const hours = service.business.hours.find((h) => h.dayOfWeek === dayOfWeek(date));
  if (!hours) return [];

  // each staff member can serve one customer at a time
  const capacity = Math.max(1, service.business._count.staff);

  const earliest = Date.now() + LEAD_MINUTES * 60_000;
  const slots: Slot[] = [];

  for (let m = hours.openMin; m + service.durationMins <= hours.closeMin; m += SLOT_STEP) {
    const start = toInstant(date, m);
    const end = new Date(start.getTime() + service.durationMins * 60_000);
    const overlapping = bookings.filter((b) => b.startsAt < end && b.endsAt > start).length;
    slots.push({
      minutes: m,
      label: label12(m),
      available: start.getTime() > earliest && overlapping < capacity,
    });
  }
  return slots;
}
