"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";

export type Result = { ok: true } | { ok: false; error: string };

const schema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Give the service a name").max(60, "Keep the name under 60 characters"),
  description: z.string().trim().max(200, "Keep the description under 200 characters").optional(),
  price: z.number().int("Price must be a whole number").min(100, "Price must be at least ₦100").max(5_000_000, "That price looks too high"),
  durationMins: z.number().int().min(15, "Shortest is 15 minutes").max(600, "Longest is 10 hours").multipleOf(15),
  isActive: z.boolean(),
});

export type ServiceInput = z.input<typeof schema>;

// the public business page and home page are cached — refresh them after any change
function refresh(slug: string) {
  updateTag(`business:${slug}`);
  updateTag("businesses");
  revalidatePath("/dashboard/services");
}

export async function saveService(input: ServiceInput): Promise<Result> {
  const owner = await requireOwner();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { id, description, ...data } = parsed.data;
  const biz = owner.business;

  if (id) {
    const existing = await prisma.service.findUnique({ where: { id } });
    if (!existing || existing.businessId !== biz.id) return { ok: false, error: "Service not found." };
    if (existing.isActive && !data.isActive) {
      const others = await prisma.service.count({ where: { businessId: biz.id, isActive: true, id: { not: id } } });
      if (others === 0) return { ok: false, error: "Keep at least one service on your booking page." };
    }
    await prisma.service.update({ where: { id }, data: { ...data, description: description || null } });
  } else {
    await prisma.service.create({ data: { ...data, description: description || null, businessId: biz.id } });
  }

  refresh(biz.slug);
  return { ok: true };
}

export async function deleteService(id: string): Promise<Result> {
  const owner = await requireOwner();
  const biz = owner.business;
  const service = await prisma.service.findUnique({ where: { id }, include: { _count: { select: { bookings: true } } } });
  if (!service || service.businessId !== biz.id) return { ok: false, error: "Service not found." };
  if (service._count.bookings > 0) {
    return { ok: false, error: "This service has bookings, so it can't be deleted. Hide it instead — old bookings keep their details." };
  }
  if (service.isActive) {
    const others = await prisma.service.count({ where: { businessId: biz.id, isActive: true, id: { not: id } } });
    if (others === 0) return { ok: false, error: "Keep at least one service on your booking page." };
  }
  await prisma.service.delete({ where: { id } });
  refresh(biz.slug);
  return { ok: true };
}
