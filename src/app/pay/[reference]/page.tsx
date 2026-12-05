import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import PageSkeleton from "@/components/page-skeleton";
import { prisma } from "@/lib/prisma";
import { HOLD_MINUTES } from "@/lib/slots";
import PayPanel from "./pay-panel";

const when = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

async function PayContent({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const b = await prisma.booking.findUnique({
    where: { reference },
    include: { service: true, business: true },
  });
  if (!b) notFound();
  if (b.status !== "PENDING") redirect(`/booking/${reference}`);

  return (
    <PayPanel
      reference={b.reference}
      amount={b.depositAmount}
      expiresAt={b.createdAt.getTime() + HOLD_MINUTES * 60_000}
      businessName={b.business.name}
      serviceName={b.service.name}
      when={when.format(b.startsAt)}
    />
  );
}

export default function PayPage({ params }: { params: Promise<{ reference: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PayContent params={params} />
    </Suspense>
  );
}
