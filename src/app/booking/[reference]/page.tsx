import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageSkeleton from "@/components/page-skeleton";
import { Check } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { naira } from "@/lib/format";
import { HOLD_MINUTES } from "@/lib/slots";

const when = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

async function BookingPageContent({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: { service: true, business: true },
  });
  if (!booking) notFound();

  const firstName = booking.customerName.split(" ")[0];
  const paid = booking.status === "CONFIRMED";
  const cancelled = booking.status === "CANCELLED";

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-20 pb-10 md:min-h-0 md:pt-24">
      <div className="relative mx-auto h-20 w-20">
        <span className={`absolute inset-0 animate-ring rounded-full ${paid ? "bg-brand" : "bg-ink"}`} />
        <div
          className={`relative flex h-20 w-20 animate-pop items-center justify-center rounded-full text-white ${
            paid ? "bg-brand" : "bg-ink"
          }`}
        >
          <Check size={34} strokeWidth={2.5} />
        </div>
      </div>
      <h1 style={{ animationDelay: "0.25s" }} className="mt-6 animate-rise text-center font-serif text-3xl">Thank you, {firstName}</h1>
      <p style={{ animationDelay: "0.35s" }} className="mt-2 animate-rise text-center text-sm text-muted">
        {paid
          ? "Deposit received — your booking is confirmed. See you soon!"
          : cancelled
          ? "This booking was cancelled. Please book another time."
          : `Your slot is held for ${HOLD_MINUTES} minutes. Pay the deposit to confirm it.`}
      </p>

      <div style={{ animationDelay: "0.5s" }} className="mt-8 animate-rise rounded-2xl bg-white p-5">
        <div className="flex justify-between text-xs uppercase tracking-wider text-muted">
          <span>Booking ref</span>
          <span>Deposit</span>
        </div>
        <div className="mt-1 flex justify-between">
          <span className="font-semibold">#{booking.reference}</span>
          <span className="font-semibold text-brand">{naira(booking.depositAmount)}</span>
        </div>
        <hr className="my-4 border-ink/5" />
        <p className="font-medium">{booking.service.name}</p>
        <p className="text-sm text-muted">{booking.business.name} · {booking.business.area}</p>
        <p className="mt-3 text-sm">{when.format(booking.startsAt)}</p>
        <p className="mt-1 text-xs text-muted">
          Balance at the shop: {naira(booking.service.price - booking.depositAmount)}
        </p>
      </div>

      <div className="mt-auto space-y-3 pt-10 md:mt-8 md:pt-0">
        {!paid && !cancelled && (
          <Link
            href={`/pay/${booking.reference}`}
            className="block w-full rounded-full bg-brand py-4 text-center font-medium text-white transition hover:bg-brand-dark"
          >
            Pay {naira(booking.depositAmount)} deposit
          </Link>
        )}
        <Link href={`/b/${booking.business.slug}`} className="block text-center text-sm text-muted">
          Back to {booking.business.name}
        </Link>
      </div>
    </div>
  );
}

export default function BookingPage({ params }: { params: Promise<{ reference: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BookingPageContent params={params} />
    </Suspense>
  );
}
