import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, LogOut, MessageCircle, Phone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import { naira } from "@/lib/format";
import { HOLD_MINUTES, lagosToday, toInstant } from "@/lib/slots";
import { logout } from "./actions";
import BookingActions from "./booking-actions";

export const metadata = { title: "Dashboard — Bookam" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function addDays(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

const time = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true });
const lagosDate = (d: Date) => new Date(d.getTime() + 60 * 60_000).toISOString().slice(0, 10);

function dayLabel(date: string, today: string) {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  if (date === addDays(today, -1)) return "Yesterday";
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

// 08031234567 / +2348031234567 → 2348031234567 for wa.me links
const waNumber = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "234");

const STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Awaiting deposit", className: "bg-amber-50 text-amber-800" },
  CONFIRMED: { label: "Deposit paid", className: "bg-brand/10 text-brand" },
  COMPLETED: { label: "Arrived", className: "bg-ink text-white" },
  NO_SHOW: { label: "No-show · deposit kept", className: "bg-red-50 text-red-700" },
  CANCELLED: { label: "Cancelled", className: "bg-sand text-muted" },
};

// bookings that count: everything except unpaid holds that have run out
const live = () => ({
  OR: [
    { status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED"] as ("CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCELLED")[] } },
    { status: "PENDING" as const, createdAt: { gt: new Date(Date.now() - HOLD_MINUTES * 60_000) } },
  ],
});

async function DashboardContent({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const owner = await requireOwner();
  const biz = owner.business;
  const today = lagosToday();
  const { date: asked } = await searchParams;
  const date = asked && DATE_RE.test(asked) ? asked : today;

  const weekStart = today;
  const weekEnd = addDays(today, 7);

  const [bookings, week] = await Promise.all([
    prisma.booking.findMany({
      where: { businessId: biz.id, startsAt: { gte: toInstant(date, 0), lt: toInstant(date, 24 * 60) }, ...live() },
      include: { service: { select: { name: true, price: true } }, staff: { select: { name: true } } },
      orderBy: { startsAt: "asc" },
    }),
    prisma.booking.findMany({
      where: {
        businessId: biz.id,
        startsAt: { gte: toInstant(weekStart, 0), lt: toInstant(weekEnd, 0) },
        status: { notIn: ["CANCELLED"] },
        ...live(),
      },
      select: { startsAt: true },
    }),
  ]);

  const perDay = new Map<string, number>();
  for (const b of week) perDay.set(lagosDate(b.startsAt), (perDay.get(lagosDate(b.startsAt)) ?? 0) + 1);
  const strip = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const active = bookings.filter((b) => b.status !== "CANCELLED");
  const paid = active.filter((b) => b.paidAt).reduce((s, b) => s + b.depositAmount, 0);
  const toCollect = active.filter((b) => b.status === "CONFIRMED").reduce((s, b) => s + b.service.price - b.depositAmount, 0);
  const noShows = active.filter((b) => b.status === "NO_SHOW").length;
  const now = new Date();
  const label = dayLabel(date, today);

  return (
    <div className="mx-auto max-w-4xl px-5 pt-6 pb-16 md:px-8 md:pt-24">
      {/* header */}
      <div className="flex items-start justify-between gap-4">
        <div className="animate-rise">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand">{biz.category} · {biz.area}</p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl">{biz.name}</h1>
          <p className="mt-1 text-sm text-muted">Signed in as {owner.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/b/${biz.slug}`}
            className="hidden items-center gap-1.5 rounded-full border border-ink/10 px-4 py-2 text-sm text-muted transition hover:text-ink sm:flex"
          >
            Booking page <ExternalLink size={14} />
          </Link>
          <form action={logout}>
            <button className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted transition hover:bg-sand hover:text-ink">
              <LogOut size={15} /> Sign out
            </button>
          </form>
        </div>
      </div>

      {/* week strip */}
      <div className="mt-8 flex items-center gap-2">
        <Link href={`/dashboard?date=${addDays(date, -1)}`} aria-label="Previous day" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink">
          <ChevronLeft size={18} />
        </Link>
        <div className="-mx-1 flex flex-1 gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
          {strip.map((d) => {
            const [y, m, dd] = d.split("-").map(Number);
            const dt = new Date(Date.UTC(y, m - 1, dd));
            const count = perDay.get(d) ?? 0;
            const on = d === date;
            return (
              <Link
                key={d}
                href={d === today ? "/dashboard" : `/dashboard?date=${d}`}
                className={`relative flex min-w-14 flex-1 flex-col items-center rounded-2xl py-2.5 transition ${on ? "bg-ink text-white" : "bg-white hover:bg-sand"}`}
              >
                <span className={`text-[11px] uppercase tracking-wider ${on ? "text-white/60" : "text-muted"}`}>
                  {d === today ? "Today" : dt.toLocaleDateString("en-NG", { weekday: "short", timeZone: "UTC" })}
                </span>
                <span className="text-lg font-semibold">{dd}</span>
                <span className={`mt-0.5 h-1.5 w-1.5 rounded-full ${count ? (on ? "bg-white" : "bg-brand") : "bg-transparent"}`} />
                {count > 0 && <span className="sr-only">{count} bookings</span>}
              </Link>
            );
          })}
        </div>
        <Link href={`/dashboard?date=${addDays(date, 1)}`} aria-label="Next day" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink">
          <ChevronRight size={18} />
        </Link>
      </div>

      {/* totals */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { k: "Bookings", v: String(active.length) },
          { k: "Deposits paid", v: naira(paid) },
          { k: "Balance to collect", v: naira(toCollect) },
          { k: "No-shows", v: String(noShows) },
        ].map((s, i) => (
          <div key={s.k} style={{ animationDelay: `${0.05 * i}s` }} className="animate-rise rounded-2xl bg-white p-4">
            <p className="text-xs text-muted">{s.k}</p>
            <p className="mt-1 font-serif text-2xl">{s.v}</p>
          </div>
        ))}
      </div>

      {/* list */}
      <div className="mt-10 flex items-baseline justify-between">
        <h2 className="font-serif text-2xl">{label}</h2>
        {date !== today && (
          <Link href="/dashboard" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
            Back to today
          </Link>
        )}
      </div>

      {bookings.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-ink/15 px-6 py-12 text-center">
          <p className="font-medium">No bookings {date === today ? "today" : "for this day"} yet.</p>
          <p className="mt-1 text-sm text-muted">Share your booking page so customers can pick a time and pay a deposit.</p>
          <Link href={`/b/${biz.slug}`} className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand">
            Open booking page <ExternalLink size={14} />
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {bookings.map((b, i) => {
            const s = STATUS[b.status];
            const done = b.status === "CANCELLED";
            const first = b.customerName.split(" ")[0];
            const msg = `Hi ${first}, it's ${biz.name}. Just a reminder of your ${b.service.name} ${label === "Today" ? "today" : label === "Tomorrow" ? "tomorrow" : `on ${label}`} at ${time.format(b.startsAt)}. See you!`;
            return (
              <li
                key={b.id}
                style={{ animationDelay: `${0.04 * i}s` }}
                className={`animate-rise rounded-2xl bg-white p-4 md:flex md:items-center md:gap-5 md:p-5 ${done ? "opacity-55" : ""}`}
              >
                <div className="flex items-start gap-4 md:flex-1">
                  <div className="w-20 shrink-0">
                    <p className="font-semibold">{time.format(b.startsAt)}</p>
                    <p className="text-xs text-muted">to {time.format(b.endsAt)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{b.customerName}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${s.className}`}>{s.label}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                      {b.service.name}
                      {b.staff ? ` · with ${b.staff.name}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {b.paidAt ? `${naira(b.depositAmount)} deposit paid · ${naira(b.service.price - b.depositAmount)} at the shop` : `${naira(b.depositAmount)} deposit not paid yet`}
                      {" · "}#{b.reference}
                    </p>
                    {b.note && <p className="mt-2 rounded-lg bg-cream px-3 py-2 text-sm">“{b.note}”</p>}
                    {!done && (
                      <div className="mt-3 flex gap-2">
                        <a href={`tel:${b.customerPhone}`} className="flex items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-xs text-muted transition hover:text-ink">
                          <Phone size={13} /> Call
                        </a>
                        <a
                          href={`https://wa.me/${waNumber(b.customerPhone)}?text=${encodeURIComponent(msg)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-xs text-muted transition hover:text-ink"
                        >
                          <MessageCircle size={13} /> WhatsApp reminder
                        </a>
                      </div>
                    )}
                  </div>
                </div>
                {!done && b.status !== "PENDING" && (
                  <div className="mt-4 flex justify-end border-t border-ink/5 pt-3 md:mt-0 md:border-0 md:pt-0">
                    <BookingActions id={b.id} status={b.status} started={b.startsAt <= now} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-4 px-5 pt-6 md:px-8 md:pt-24">
      <div className="h-16 w-2/3 animate-pulse rounded-2xl bg-sand" />
      <div className="h-20 animate-pulse rounded-2xl bg-sand" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-sand" />)}
      </div>
      <div className="h-24 animate-pulse rounded-2xl bg-sand" />
      <div className="h-24 animate-pulse rounded-2xl bg-sand" />
    </div>
  );
}

export default function DashboardPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
