import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Scissors, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import HomeHero from "@/components/home-hero";
import Reveal from "@/components/motion/reveal";
import Marquee from "@/components/motion/marquee";

const getBusinesses = () => prisma.business.findMany({ orderBy: { createdAt: "asc" } });

const iconFor = (category: string) =>
  /barb/i.test(category) ? Scissors : /hair|beauty|glam|makeup/i.test(category) ? Sparkles : CalendarDays;

export default function Home() {
  return (
    <>
      <HomeHero
        chips={
          <Suspense fallback={null}>
            <Chips />
          </Suspense>
        }
      />
      <Marquee />
      <section id="businesses" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-14 md:px-8 md:py-20">
        <Reveal>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-brand">Near you in Ibadan</p>
          <h2 className="mt-2 font-serif text-3xl md:text-5xl">Book a slot, skip the queue.</h2>
        </Reveal>
        <Suspense fallback={<ListSkeleton />}>
          <BusinessList />
        </Suspense>
      </section>
    </>
  );
}

async function Chips() {
  const businesses = await getBusinesses();
  // one quick-action chip per category
  const chips = [...new Map(businesses.map((b) => [b.category, b])).values()];
  return chips.map((b, i) => {
    const Icon = iconFor(b.category);
    return (
      <Link
        key={b.id}
        href={`/b/${b.slug}`}
        className="flex animate-rise items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-2.5 text-sm text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
        style={{ animationDelay: `calc(var(--d) + ${0.5 + i * 0.1}s)` }}
      >
        <Icon size={15} /> {b.category}
      </Link>
    );
  });
}

async function BusinessList() {
  const businesses = await getBusinesses();
  return (
    <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {businesses.map((b, i) => (
        <li key={b.id}>
          <Reveal delay={i * 140}>
          <Link
            href={`/b/${b.slug}`}
            className="group relative block aspect-[4/3] overflow-hidden rounded-3xl bg-ink text-white sm:aspect-[4/5]"
          >
            {b.coverImage && (
              <Image
                src={b.coverImage}
                alt={b.name}
                fill
                sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/25 to-ink/10" />
            <span className="absolute left-5 top-5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md">
              {b.category}
            </span>
            <span className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink opacity-0 transition group-hover:opacity-100">
              <ArrowUpRight size={18} />
            </span>
            <div className="absolute inset-x-0 bottom-0 p-6">
              <p className="font-serif text-3xl">{b.name}</p>
              {b.tagline && <p className="mt-1 font-serif italic text-white/80">{b.tagline}</p>}
              <p className="mt-3 flex items-center gap-1 text-sm text-white/70">
                <MapPin size={14} /> {b.area}, {b.city}
              </p>
            </div>
          </Link>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="aspect-[4/3] animate-pulse rounded-3xl bg-sand sm:aspect-[4/5]" />
      ))}
    </div>
  );
}
