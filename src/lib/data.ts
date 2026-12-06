// Cached reads for data that rarely changes (businesses, services, hours).
// First request hits the database; after that it's served from memory for a few minutes.
// Bookings/slots are NOT cached — they must always be fresh.
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function getBusinesses() {
  "use cache";
  cacheLife("minutes");
  cacheTag("businesses");
  return prisma.business.findMany({ orderBy: { createdAt: "asc" } });
}

export async function getBusinessPage(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("businesses", `business:${slug}`);
  return prisma.business.findUnique({
    where: { slug },
    include: { hours: true, services: { where: { isActive: true }, orderBy: { price: "asc" } } },
  });
}
