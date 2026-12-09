"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, startSession } from "@/lib/auth";
import { photos } from "@/lib/photos";
import { CATEGORIES } from "@/lib/categories";


const schema = z.object({
  // honeypot: real people never see or fill this field
  website: z.string().max(0).optional(),
  account: z.object({
    name: z.string().trim().min(2, "Enter your name"),
    email: z.email("Enter a valid email").transform((e) => e.trim().toLowerCase()),
    password: z.string().min(8, "Password must be at least 8 characters").max(100),
  }),
  business: z.object({
    name: z.string().trim().min(2, "Enter your business name").max(60),
    category: z.enum(CATEGORIES, "Pick a category"),
    area: z.string().trim().min(2, "Enter your area, e.g. Bodija").max(40),
    city: z.string().trim().min(2, "Enter your city").max(40),
    phone: z.string().trim().regex(/^(\+?234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number"),
    tagline: z.string().trim().max(80, "Keep the tagline under 80 characters").optional(),
  }),
  services: z
    .array(
      z.object({
        name: z.string().trim().min(2, "Every service needs a name").max(60),
        price: z.number().int().min(100, "Every service needs a price (at least ₦100)").max(5_000_000),
        durationMins: z.number().int().min(15).max(600).multipleOf(15),
      }),
    )
    .min(1, "Add at least one service")
    .max(20, "Add up to 20 services for now"),
  days: z.array(z.number().int().min(0).max(6)).min(1, "Pick at least one day you're open"),
  openMin: z.number().int().min(0).max(1440),
  closeMin: z.number().int().min(0).max(1440),
  depositPercent: z.number().int().min(0).max(100),
}).refine((d) => d.closeMin - d.openMin >= 30, { message: "Closing time must be after opening time", path: ["closeMin"] });

export type SignupInput = z.input<typeof schema>;
export type SignupResult = { ok: false; error: string; step: number };

// which step of the form an error belongs to, so the form can jump back to it
const stepOf = (path: PropertyKey[]) =>
  path[0] === "account" ? 0 : path[0] === "business" ? 1 : path[0] === "services" ? 2 : 3;

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "business"
  );
}

async function uniqueSlug(name: string) {
  const base = slugify(name);
  const taken = new Set((await prisma.business.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((b) => b.slug));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

// a real photo to start with, until the owner can upload their own
function defaultCover(category: string) {
  if (category === "Barbershop") return photos.heroBarber;
  if (category === "Hair & Beauty") return photos.heroBraiding;
  if (["Makeup", "Nails", "Spa & Massage"].includes(category)) return photos.heroGlam;
  return null;
}

export async function signUp(input: SignupInput): Promise<SignupResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, step: stepOf(issue.path) };
  }
  const d = parsed.data;
  if (d.website) return { ok: false, error: "Something went wrong. Please try again.", step: 0 };

  if (await prisma.owner.findUnique({ where: { email: d.account.email } })) {
    return { ok: false, error: "There's already an account with this email. Sign in instead.", step: 0 };
  }

  const slug = await uniqueSlug(d.business.name);
  let ownerId: string;
  try {
    const biz = await prisma.business.create({
      data: {
        slug,
        name: d.business.name,
        category: d.business.category,
        area: d.business.area,
        city: d.business.city,
        phone: d.business.phone,
        tagline: d.business.tagline || null,
        coverImage: defaultCover(d.business.category),
        depositPercent: d.depositPercent,
        owner: { create: { name: d.account.name, email: d.account.email, passwordHash: await hashPassword(d.account.password) } },
        // the owner is the first (and for now only) chair
        staff: { create: [{ name: d.account.name.split(" ")[0], role: "Owner" }] },
        services: { create: d.services },
        hours: { create: [...new Set(d.days)].map((dayOfWeek) => ({ dayOfWeek, openMin: d.openMin, closeMin: d.closeMin })) },
      },
      include: { owner: { select: { id: true } } },
    });
    ownerId = biz.owner!.id;
  } catch (e) {
    // two sign-ups with the same email or name at the same moment
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      return { ok: false, error: "That email or business name was just taken. Please try again.", step: 0 };
    }
    throw e;
  }

  updateTag("businesses");
  await startSession(ownerId);
  redirect("/dashboard?welcome=1");
}
