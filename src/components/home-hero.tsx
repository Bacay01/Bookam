"use client";

import Image from "next/image";
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { photos } from "@/lib/photos";
import Parallax from "@/components/motion/parallax";

// true once the splash has played in this tab, so it doesn't replay on client navigation
let played = false;

const DRIPS = [90, 150, 70, 190, 110, 60, 170, 100, 130, 80, 160, 120]; // px, uneven on purpose

function greet() {
  const h = (new Date().getUTCHours() + 1) % 24; // Lagos time
  return h < 12 ? "Good morning." : h < 17 ? "Good afternoon." : "Good evening.";
}
const noop = () => () => {};

function Eyes({ big = false }: { big?: boolean }) {
  const eye = big ? "h-10 w-3.5" : "h-4 w-1.5";
  return (
    <div className={`flex ${big ? "gap-5" : "gap-2"}`}>
      {[0, 1].map((i) => (
        <span
          key={i}
          className={`${eye} animate-blink rounded-full bg-white`}
          style={big ? { animationDuration: "1.3s" } : undefined}
        />
      ))}
    </div>
  );
}

function Splash({ onDone }: { onDone: () => void }) {
  const [melting, setMelting] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t1 = setTimeout(() => setMelting(true), reduce ? 200 : 1400);
    const t2 = setTimeout(onDone, reduce ? 400 : 2600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      onClick={() => setMelting(true)}
      aria-hidden
      className={`fixed inset-0 z-50 h-dvh transition-transform duration-[1200ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
        melting ? "-translate-y-[160%]" : ""
      }`}
    >
      <div className="flex h-full items-center justify-center bg-brand">
        <Eyes big />
      </div>
      {/* the drips hanging off the bottom edge — they stretch as the colour pulls up */}
      <div className="absolute inset-x-0 top-full flex">
        {DRIPS.map((h, i) => (
          <span
            key={i}
            className="origin-top rounded-b-full bg-brand transition-transform duration-[1200ms] ease-in"
            style={{
              height: h,
              flexGrow: 1 + (i % 3),
              transform: `scaleY(${melting ? 1.9 : 0.12})`,
              transitionDelay: `${(i % 4) * 70}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

const SLIDES = [
  { src: photos.heroBarber, caption: "Fresh cuts" },
  { src: photos.heroBraiding, caption: "Braids & styling" },
  { src: photos.heroGlam, caption: "Soft glam" },
];

export default function HomeHero({ chips }: { chips: ReactNode }) {
  const [showSplash, setShowSplash] = useState(() => !played);
  const [delay] = useState(() => (played ? 0 : 2.1)); // seconds — wait for the splash on first load
  const [[active, prev], setSlide] = useState<[number, number]>([0, -1]);
  const setActive = (next: number | ((a: number) => number)) =>
    setSlide(([a]) => [typeof next === "function" ? next(a) : next, a]);
  const greeting = useSyncExternalStore(noop, greet, () => "Welcome.");

  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % SLIDES.length), 6500);
    return () => clearInterval(id);
  }, []);

  const hideSplash = () => {
    played = true;
    setShowSplash(false);
  };

  const at = (extra: number) => ({ animationDelay: `${delay + extra}s` });

  return (
    <>
      {showSplash && <Splash onDone={hideSplash} />}

      <section
        className="relative h-[92dvh] min-h-[600px] overflow-hidden bg-ink text-white"
        style={{ "--d": `${delay}s` } as CSSProperties}
      >
        {/* cinematic slideshow: slow zoom-out + crossfade, drifting slower than the page (parallax) */}
        <Parallax speed={0.4} className="absolute inset-0">
        {SLIDES.map((s, i) =>
          i === active || i === prev ? (
            <Image
              key={s.src}
              src={s.src}
              alt=""
              fill
              priority={i === 0}
              quality={70}
              sizes="100vw"
              className={`object-cover transition-opacity duration-[1600ms] ${
                i === active ? "animate-kenburns opacity-100" : "opacity-0"
              }`}
            />
          ) : null,
        )}
        </Parallax>

        {/* smart overlay: dark where the text sits, clear in the middle, darker top for the navbar */}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-ink/50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_40%,transparent_30%,rgba(12,10,9,0.55)_100%)]" />
        <div className="absolute inset-y-0 left-0 hidden w-2/3 bg-gradient-to-r from-ink/70 to-transparent md:block" />

        <Parallax speed={0.15} fadeOver={520} className="relative h-full">
        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-end px-6 pb-12 md:px-8 md:pb-20">
          <button
            aria-label="Bookam"
            className="flex h-14 w-14 animate-pop items-center justify-center rounded-full bg-brand shadow-[inset_-6px_-9px_16px_rgba(0,0,0,0.28),inset_5px_6px_12px_rgba(255,255,255,0.18),0_14px_28px_-10px_rgba(0,0,0,0.7)] transition active:scale-90"
            style={at(0)}
          >
            <span className="animate-float">
              <Eyes />
            </span>
          </button>

          <h1
            className="mt-6 animate-rise font-serif text-5xl leading-[1.05] [text-shadow:0_2px_30px_rgba(0,0,0,0.35)] md:text-7xl"
            style={at(0.2)}
          >
            {greeting}
          </h1>
          <p className="mt-3 max-w-md animate-rise text-lg text-white/80" style={at(0.35)}>
            Who are we booking today? Your barber, stylist or MUA — no more &ldquo;are you free Saturday?&rdquo; DMs.
          </p>

          <div className="mt-7 flex flex-wrap gap-2">{chips}</div>

          {/* slide indicator */}
          <div className="mt-10 flex items-center gap-3 text-xs text-white/70">
            {SLIDES.map((s, i) => (
              <button
                key={s.src}
                onClick={() => setActive(i)}
                aria-label={s.caption}
                className={`h-1 rounded-full transition-all duration-500 ${i === active ? "w-10 bg-white" : "w-4 bg-white/35"}`}
              />
            ))}
            <span key={active} className="ml-2 animate-rise uppercase tracking-widest">{SLIDES[active].caption}</span>
          </div>
        </div>
        </Parallax>
      </section>
    </>
  );
}
