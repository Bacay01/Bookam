"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Moves with scroll at a different speed (and optionally fades out). */
export default function Parallax({
  children,
  speed = 0.35,
  fadeOver,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  fadeOver?: number; // px of scroll over which it fades to 0
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const y = window.scrollY;
        el.style.transform = `translate3d(0, ${y * speed}px, 0)`;
        if (fadeOver) el.style.opacity = String(Math.max(0, 1 - y / fadeOver));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      cancelAnimationFrame(raf);
    };
  }, [speed, fadeOver]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}
