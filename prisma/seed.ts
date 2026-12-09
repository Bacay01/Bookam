import "dotenv/config";
import { createPrisma } from "../src/lib/prisma";
import { photos } from "../src/lib/photos";
import { hashPassword } from "../src/lib/password";
const prisma = createPrisma();

const weekHours = (open: number, close: number, closedSunday = true) =>
  [0, 1, 2, 3, 4, 5, 6]
    .filter((d) => !(closedSunday && d === 0))
    .map((dayOfWeek) => ({ dayOfWeek, openMin: open, closeMin: close }));

async function main() {
  await prisma.booking.deleteMany();
  await prisma.business.deleteMany();

  const demoPassword = await hashPassword("bookam-demo");

  await prisma.business.create({
    data: {
      owner: { create: { email: "owner@faderepublic.test", name: "Tunde", passwordHash: demoPassword } },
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
      owner: { create: { email: "tolu@glowbytolu.test", name: "Tolu", passwordHash: demoPassword } },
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

  await seedBookings();
}

/* ---------- demo bookings, so the owner dashboard has something to show ---------- */

const LAGOS_OFFSET = 60;
const lagosToday = () => new Date(Date.now() + LAGOS_OFFSET * 60_000).toISOString().slice(0, 10);
const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const at = (date: string, hhmm: string) => {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + (h * 60 + min - LAGOS_OFFSET) * 60_000);
};

// [day offset from today, time, service, staff index, customer, phone, note?]
type Row = [number, string, string, number, string, string, string?];

const FADE: Row[] = [
  [-1, "10:00", "Skin fade", 0, "Kunle Adeyemi", "08031110001"],
  [-1, "13:30", "Low cut", 1, "Ifeanyi Okafor", "08031110002"],
  [-1, "17:00", "Cut + dye", 0, "Bayo Salami", "08031110003"],
  [0, "09:30", "Low cut", 0, "Segun Oladipo", "08031110004"],
  [0, "10:00", "Beard trim & shape", 1, "Chidi Eze", "08031110005"],
  [0, "11:30", "Skin fade", 0, "Damilare Bello", "08031110006", "Please keep the top long"],
  [0, "14:00", "Cut + dye", 1, "Femi Ajayi", "08031110007"],
  [0, "16:30", "Skin fade", 0, "Yusuf Lawal", "08031110008"],
  [0, "18:00", "Low cut", 1, "Tobi Akande", "08031110009"],
  [1, "10:00", "Skin fade", 0, "Ayo Ogunleye", "08031110010"],
  [1, "15:00", "Low cut", 1, "Emeka Nwosu", "08031110011"],
  [2, "12:00", "Cut + dye", 0, "Sola Adebayo", "08031110012"],
  [3, "09:00", "Low cut", 0, "Kayode Fashola", "08031110013"],
  [3, "17:30", "Beard trim & shape", 1, "Uche Obi", "08031110014"],
  [5, "11:00", "Skin fade", 0, "Lanre Adisa", "08031110015"],
];

const GLOW: Row[] = [
  [0, "09:00", "Wig installation", 0, "Funmi Ojo", "08032220001"],
  [0, "12:00", "Soft glam makeup", 0, "Adaeze Nnaji", "08032220002", "Owambe at 3pm"],
  [0, "14:00", "Silk press", 0, "Bisola Ade", "08032220003"],
  [1, "08:00", "Knotless braids (mid-back)", 0, "Kemi Alade", "08032220004"],
  [4, "10:00", "Wig installation", 0, "Zainab Musa", "08032220005"],
];

async function seedBookings() {
  const today = lagosToday();
  const now = Date.now();
  for (const [slug, rows] of [["fade-republic", FADE], ["glow-by-tolu", GLOW]] as const) {
    const biz = await prisma.business.findUniqueOrThrow({ where: { slug }, include: { services: true, staff: true } });
    let n = 0;
    for (const [offset, hhmm, serviceName, staffIdx, customerName, customerPhone, note] of rows) {
      const service = biz.services.find((s) => s.name === serviceName)!;
      const startsAt = at(addDays(today, offset), hhmm);
      const endsAt = new Date(startsAt.getTime() + service.durationMins * 60_000);
      const past = endsAt.getTime() < now;
      n++;
      // past bookings: mostly arrived, every fourth a no-show
      const status = past ? (n % 4 === 0 ? "NO_SHOW" : "COMPLETED") : "CONFIRMED";
      await prisma.booking.create({
        data: {
          reference: `BKM-${slug === "fade-republic" ? "F" : "G"}${String(n).padStart(4, "0")}`,
          businessId: biz.id,
          serviceId: service.id,
          staffId: biz.staff[staffIdx]?.id,
          customerName,
          customerPhone,
          note,
          startsAt,
          endsAt,
          status,
          depositAmount: Math.round((service.price * biz.depositPercent) / 100),
          paidAt: new Date(startsAt.getTime() - 2 * 86_400_000),
        },
      });
    }
  }
}

main()
  .then(() => console.log("🌱 Seeded"))
  .finally(() => prisma.$disconnect());
