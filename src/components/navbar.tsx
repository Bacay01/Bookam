"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // pages that open with a full-bleed photo get a see-through navbar until you scroll
  const overHero = pathname === "/" || /^\/b\/[^/]+$/.test(pathname);
  const solid = !overHero || scrolled;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 hidden transition-colors duration-300 md:block ${
        solid ? "border-b border-ink/5 bg-cream/85 text-ink backdrop-blur" : "bg-transparent text-white"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center gap-1 rounded-full bg-brand shadow-[inset_-3px_-4px_8px_rgba(0,0,0,0.25)]">
            <span className="h-2.5 w-1 rounded-full bg-white" />
            <span className="h-2.5 w-1 rounded-full bg-white" />
          </span>
          <span className="font-serif text-xl">Bookam</span>
        </Link>
        <div className="flex items-center gap-6 text-sm">
          <Link href="/#businesses" className={solid ? "text-muted hover:text-ink" : "text-white/80 hover:text-white"}>
            Browse
          </Link>
          <Link href="/owner/login" className={solid ? "text-muted hover:text-ink" : "text-white/80 hover:text-white"}>
            For owners
          </Link>
          <Link
            href="/#for-business"
            className={`rounded-full px-4 py-2 font-medium transition ${
              solid ? "bg-ink text-white hover:bg-brand" : "bg-white text-ink hover:bg-white/85"
            }`}
          >
            List your business
          </Link>
        </div>
      </nav>
    </header>
  );
}
