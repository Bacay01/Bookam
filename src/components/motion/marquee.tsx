const ITEMS = ["Low cut", "Skin fade", "Knotless braids", "Silk press", "Soft glam", "Wig install", "Beard shape", "Cut + dye"];

/** Endless scrolling strip of services. Pauses on hover. */
export default function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="group overflow-hidden border-y border-ink/10 bg-cream py-5 md:py-7">
      <div className="flex w-max animate-marquee will-change-transform items-center gap-8 group-hover:[animation-play-state:paused] md:gap-12">
        {row.map((item, i) => (
          <span key={i} className="flex items-center gap-8 md:gap-12">
            <span className={`font-serif text-3xl md:text-5xl ${i % 2 ? "italic text-brand" : "text-ink"}`}>{item}</span>
            <span className="text-xl text-brand/50">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
