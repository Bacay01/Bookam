import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import OwnerHeader from "../owner-header";
import ServiceEditor from "./service-editor";

export const metadata = { title: "Services — Bookam" };

async function ServicesContent() {
  const owner = await requireOwner();
  const services = await prisma.service.findMany({
    where: { businessId: owner.business.id },
    include: { _count: { select: { bookings: true } } },
    orderBy: [{ isActive: "desc" }, { price: "asc" }],
  });

  return (
    <div className="mx-auto max-w-4xl px-5 pt-6 pb-16 md:px-8 md:pt-24">
      <OwnerHeader active="services" owner={owner} />
      <div className="mt-8 flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-2xl">Services</h2>
        <p className="text-sm text-muted">{services.filter((s) => s.isActive).length} on your booking page</p>
      </div>
      <p className="mt-1 text-sm text-muted">What customers can book, how much it costs and how long it takes. Changes show on your booking page straight away.</p>
      <div className="mt-5">
        <ServiceEditor
          deposit={owner.business.depositPercent}
          services={services.map((s) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            price: s.price,
            durationMins: s.durationMins,
            isActive: s.isActive,
            bookings: s._count.bookings,
          }))}
        />
      </div>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl space-y-3 px-5 pt-6 md:px-8 md:pt-24">{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-sand" />)}</div>}>
      <ServicesContent />
    </Suspense>
  );
}
