"use client";

import { useEffect, useRef, useState } from "react";

/** Counts the number inside a string up from 0, e.g. "₦2,500" or "30%". */
export default function CountUp({ value, duration = 1100 }: { value: string; duration?: number }) {
  const match = value.match(/^(\D*)([\d,]+)(\D*)$/);
  const target = match ? parseInt(match[2].replace(/,/g, ""), 10) : 0;
  const hasNumber = Boolean(match);
  const [n, setN] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !hasNumber) return;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / duration);
        setN(Math.round(target * (1 - Math.pow(1 - p, 3)))); // ease-out cubic
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target, duration, hasNumber]);

  if (!match) return <span>{value}</span>;
  return (
    <span ref={ref} className="tabular-nums">
      {match[1]}
      {n.toLocaleString("en-NG")}
      {match[3]}
    </span>
  );
}
