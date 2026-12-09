"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";

const day = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    open: z.boolean(),
    openMin: z.number().int().min(0).max(24 * 60),
    closeMin: z.number().int().min(0).max(24 * 60),
  })
  .refine((d) => !d.open || d.closeMin - d.openMin >= 30, { message: "Closing time must be at least 30 minutes after opening." });

const schema = z.object({
  depositPercent: z.number().int().min(0, "Deposit can't be below 0%").max(100, "Deposit can't be above 100%"),
  hours: z.array(day).length(7),
});

export type SettingsInput = z.input<typeof schema>;
export type Result = { ok: true } | { ok: false; error: string };

export async function saveSettings(input: SettingsInput): Promise<Result> {
  const owner = await requireOwner();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { depositPercent, hours } = parsed.data;
  if (new Set(hours.map((h) => h.dayOfWeek)).size !== 7) return { ok: false, error: "Something went wrong with the days. Refresh and try again." };
  if (!hours.some((h) => h.open)) return { ok: false, error: "Open at least one day, or customers can't book." };

  const biz = owner.business;
  await prisma.$transaction([
    prisma.business.update({ where: { id: biz.id }, data: { depositPercent } }),
    prisma.openingHour.deleteMany({ where: { businessId: biz.id } }),
    prisma.openingHour.createMany({
      data: hours.filter((h) => h.open).map((h) => ({ businessId: biz.id, dayOfWeek: h.dayOfWeek, openMin: h.openMin, closeMin: h.closeMin })),
    }),
  ]);

  // booking page, slot picker and home page all read these
  updateTag(`business:${biz.slug}`);
  updateTag("businesses");
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
