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

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-20 pb-10 md:min-h-0 md:pt-24">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-ink text-white">
        <Check size={34} strokeWidth={2.5} />
      </div>
      <h1 className="mt-6 text-center font-serif text-3xl">Thank you, {firstName}</h1>
      <p className="mt-2 text-center text-sm text-muted">
        {paid
          ? "Your booking is confirmed. See you soon!"
          : `Your slot is held for ${HOLD_MINUTES} minutes. Pay the deposit to confirm it.`}
      </p>

      <div className="mt-8 rounded-2xl bg-white p-5">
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
        {!paid && (
          <button disabled className="w-full rounded-full bg-ink py-4 font-medium text-white opacity-60">
            Pay {naira(booking.depositAmount)} with Paystack · coming next
          </button>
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
