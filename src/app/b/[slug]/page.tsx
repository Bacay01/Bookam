import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageSkeleton from "@/components/page-skeleton";
import { ArrowLeft, Clock, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { naira, duration } from "@/lib/format";
import Reveal from "@/components/motion/reveal";
import Parallax from "@/components/motion/parallax";
import CountUp from "@/components/motion/count-up";

const steps = [
  ["Pick a service", "Choose what you want done."],
  ["Choose a time", "See open slots, no back-and-forth."],
  ["Pay a deposit", "Secures your slot via Paystack."],
  ["Show up", "Pay the balance after your service."],
];

async function BusinessPageContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const biz = await prisma.business.findUnique({
    where: { slug },
    include: { services: { where: { isActive: true }, orderBy: { price: "asc" } } },
  });
  if (!biz) notFound();

  const from = biz.services[0]?.price ?? 0;

  return (
    <div className="pb-24">
      {/* cinematic hero */}
      <section className="relative h-[70dvh] min-h-[480px] overflow-hidden bg-brand text-white">
        {biz.coverImage && (
          <Parallax speed={0.4} className="absolute inset-0">
            <Image src={biz.coverImage} alt={biz.name} fill priority sizes="100vw" className="animate-kenburns object-cover" />
          </Parallax>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/55" />
        <div className="absolute inset-y-0 left-0 hidden w-2/3 bg-gradient-to-r from-ink/70 to-transparent md:block" />

        <Link
          href="/"
          aria-label="Back"
          className="absolute left-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/15 backdrop-blur-md md:hidden"
        >
          <ArrowLeft size={18} />
        </Link>

        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-end px-6 pb-24 md:px-8 md:pb-28">
          <span className="w-fit animate-rise rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md">
            {biz.category}
          </span>
          <h1 style={{ animationDelay: "0.12s" }} className="mt-4 animate-rise font-serif text-5xl leading-none [text-shadow:0_2px_30px_rgba(0,0,0,0.35)] md:text-7xl">
            {biz.name}
          </h1>
          {biz.tagline && <p style={{ animationDelay: "0.24s" }} className="mt-3 animate-rise font-serif text-xl italic text-white/85 md:text-2xl">{biz.tagline}</p>}
          <p style={{ animationDelay: "0.36s" }} className="mt-3 flex animate-rise items-center gap-1 text-sm text-white/75">
            <MapPin size={14} /> {biz.area}, {biz.city}
          </p>
        </div>
      </section>

      {/* stats card overlapping the hero */}
      <div className="relative mx-auto -mt-14 max-w-6xl px-6 md:px-8">
        <div style={{ animationDelay: "0.45s" }} className="grid max-w-xl animate-rise grid-cols-3 divide-x divide-ink/10 rounded-3xl bg-white py-5 text-center shadow-[0_20px_50px_-20px_rgba(0,0,0,0.35)]">
          <Stat value={String(biz.services.length)} label="Services" />
          <Stat value={naira(from)} label="From" />
          <Stat value={`${biz.depositPercent}%`} label="Deposit" />
        </div>
      </div>

      <div className="mx-auto mt-12 grid max-w-6xl gap-12 px-6 md:px-8 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <Reveal>
            <h2 className="font-serif text-3xl md:text-4xl">Services</h2>
          </Reveal>
          <ul className="mt-5 space-y-3">
            {biz.services.map((s, i) => (
              <li key={s.id}>
                <Reveal delay={i * 90}>
                <Link
                  href={`/b/${biz.slug}/book?service=${s.id}`}
                  className="group flex items-center gap-4 rounded-3xl bg-white p-3 pr-5 transition hover:shadow-lg active:scale-[0.98]"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-sand md:h-24 md:w-24">
                    {s.image && (
                      <Image
                        src={s.image}
                        alt={s.name}
                        fill
                        sizes="96px"
                        className="object-cover transition duration-500 group-hover:scale-110"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium md:text-lg">{s.name}</p>
                    {s.description && <p className="mt-0.5 hidden text-sm text-muted md:block">{s.description}</p>}
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <Clock size={12} /> {duration(s.durationMins)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-serif text-lg md:text-xl">{naira(s.price)}</p>
                    <p className="text-xs font-medium text-brand">Book →</p>
                  </div>
                </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Reveal delay={200} className="space-y-10">
          {biz.about && (
            <div>
              <h2 className="font-serif text-2xl">About</h2>
              <p className="mt-3 leading-relaxed text-muted">{biz.about}</p>
            </div>
          )}
          <div>
            <h2 className="font-serif text-2xl">How booking works</h2>
            <ol className="mt-4 space-y-4">
              {steps.map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-medium">{title}</p>
                    <p className="text-sm text-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          </Reveal>
        </aside>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-serif text-lg">
        <CountUp value={value} />
      </p>
      <p className="text-[11px] uppercase tracking-wider text-muted">{label}</p>
    </div>
  );
}

export default function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BusinessPageContent params={params} />
    </Suspense>
  );
}
