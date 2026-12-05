import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageSkeleton from "@/components/page-skeleton";
import { prisma } from "@/lib/prisma";
import { upcomingDays } from "@/lib/slots";
import BookingFlow from "./booking-flow";

async function BookPageContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string }>;
}) {
  const { slug } = await params;
  const { service: serviceId } = await searchParams;

  const biz = await prisma.business.findUnique({
    where: { slug },
    include: { hours: true, services: { where: { isActive: true }, orderBy: { price: "asc" } } },
  });
  if (!biz) notFound();

  const service = biz.services.find((s) => s.id === serviceId) ?? biz.services[0];
  if (!service) notFound();

  const openDays = new Set(biz.hours.map((h) => h.dayOfWeek));
  const days = upcomingDays(14).map((d) => ({ ...d, open: openDays.has(d.dow) }));

  return (
    <BookingFlow
      business={{ slug: biz.slug, name: biz.name, depositPercent: biz.depositPercent }}
      service={{ id: service.id, name: service.name, price: service.price, durationMins: service.durationMins }}
      deposit={Math.round((service.price * biz.depositPercent) / 100)}
      days={days}
    />
  );
}

export default function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BookPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
