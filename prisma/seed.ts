import "dotenv/config";
import { createPrisma } from "../src/lib/prisma";
import { photos } from "../src/lib/photos";
const prisma = createPrisma();

const weekHours = (open: number, close: number, closedSunday = true) =>
  [0, 1, 2, 3, 4, 5, 6]
    .filter((d) => !(closedSunday && d === 0))
    .map((dayOfWeek) => ({ dayOfWeek, openMin: open, closeMin: close }));

async function main() {
  await prisma.booking.deleteMany();
  await prisma.business.deleteMany();

  await prisma.business.create({
    data: {
      slug: "fade-republic",
      name: "Fade Republic",
      category: "Barbershop",
      tagline: "Clean cuts, no long waiting.",
      about: "Walk in fresh, walk out sharper. Book your slot and skip the queue.",
      area: "Bodija",
      phone: "08000000001",
      coverImage: photos.fadeCover,
      depositPercent: 30,
      services: {
        create: [
          { name: "Low cut", price: 3000, durationMins: 30, image: photos.lowCut, description: "Clipper cut, lining and finish." },
          { name: "Skin fade", price: 5000, durationMins: 45, image: photos.skinFade, description: "Skin fade with shape-up." },
          { name: "Beard trim & shape", price: 2500, durationMins: 20, image: photos.beard },
          { name: "Cut + dye", price: 8000, durationMins: 75, image: photos.cutDye, description: "Any cut with black or colour dye." },
        ],
      },
      staff: { create: [{ name: "Tunde", role: "Head barber" }, { name: "Emeka", role: "Barber" }] },
      hours: { create: weekHours(9 * 60, 20 * 60) },
    },
  });

  await prisma.business.create({
    data: {
      slug: "glow-by-tolu",
      name: "Glow by Tolu",
      category: "Hair & Beauty",
      tagline: "Braids, wigs and soft glam.",
      about: "Home studio in Akobo. Deposit secures your slot — balance on arrival.",
      area: "Akobo",
      phone: "08000000002",
      coverImage: photos.glowCover,
      depositPercent: 40,
      services: {
        create: [
          { name: "Knotless braids (mid-back)", price: 25000, durationMins: 300, image: photos.braids },
          { name: "Wig installation", price: 10000, durationMins: 90, image: photos.wig },
          { name: "Soft glam makeup", price: 15000, durationMins: 60, image: photos.makeup },
          { name: "Silk press", price: 12000, durationMins: 120, image: photos.silkPress },
        ],
      },
      staff: { create: [{ name: "Tolu", role: "Stylist & MUA" }] },
      hours: { create: weekHours(8 * 60, 18 * 60, false) },
    },
  });
}

main()
  .then(() => console.log("🌱 Seeded"))
  .finally(() => prisma.$disconnect());
