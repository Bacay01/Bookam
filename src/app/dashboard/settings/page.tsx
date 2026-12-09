import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import OwnerHeader from "../owner-header";
import SettingsForm from "./settings-form";

export const metadata = { title: "Hours & deposit — Bookam" };

async function SettingsContent() {
  const owner = await requireOwner();
  const biz = owner.business;
  const [hours, cheapest] = await Promise.all([
    prisma.openingHour.findMany({ where: { businessId: biz.id } }),
    prisma.service.findFirst({ where: { businessId: biz.id, isActive: true }, orderBy: { price: "asc" }, select: { price: true } }),
  ]);

  // one row per weekday; closed days get sensible default times for when they're switched on
  const initialHours = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
    const h = hours.find((x) => x.dayOfWeek === dayOfWeek);
    return { dayOfWeek, open: !!h, openMin: h?.openMin ?? 9 * 60, closeMin: h?.closeMin ?? 18 * 60 };
  });

  return (
    <div className="mx-auto max-w-4xl px-5 pt-6 pb-16 md:px-8 md:pt-24">
      <OwnerHeader active="settings" owner={owner} />
      <div className="mt-8">
        <SettingsForm initialHours={initialHours} initialDeposit={biz.depositPercent} samplePrice={cheapest?.price ?? 5000} />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl space-y-3 px-5 pt-6 md:px-8 md:pt-24"><div className="h-96 animate-pulse rounded-2xl bg-sand" /></div>}>
      <SettingsContent />
    </Suspense>
  );
}
