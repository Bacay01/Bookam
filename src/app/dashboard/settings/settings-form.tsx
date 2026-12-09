"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import { naira } from "@/lib/format";
import { saveSettings } from "./actions";

type Day = { dayOfWeek: number; open: boolean; openMin: number; closeMin: number };

const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // show Monday first
const TIMES = Array.from({ length: 41 }, (_, i) => 240 + i * 30); // 4:00 AM … midnight

const label = (m: number) => {
  if (m === 24 * 60) return "Midnight";
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

const select =
  "w-full rounded-xl border border-ink/10 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:opacity-40";

export default function SettingsForm({ initialHours, initialDeposit, samplePrice }: { initialHours: Day[]; initialDeposit: number; samplePrice: number }) {
  const [hours, setHours] = useState<Day[]>(initialHours);
  const [deposit, setDeposit] = useState(initialDeposit);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const dirty = deposit !== initialDeposit || JSON.stringify(hours) !== JSON.stringify(initialHours);
  const update = (dow: number, patch: Partial<Day>) => {
    setMsg(null);
    setHours((hs) => hs.map((h) => (h.dayOfWeek === dow ? { ...h, ...patch } : h)));
  };

  const copyMonday = () => {
    const mon = hours.find((h) => h.dayOfWeek === 1)!;
    setMsg(null);
    setHours((hs) => hs.map((h) => (h.dayOfWeek === 0 || h.dayOfWeek === 1 ? h : { ...h, open: mon.open, openMin: mon.openMin, closeMin: mon.closeMin })));
  };

  const save = () =>
    start(async () => {
      const res = await saveSettings({ depositPercent: deposit, hours });
      setMsg(res.ok ? { ok: true, text: "Saved. Your booking page is updated." } : { ok: false, text: res.error });
    });

  const sampleDeposit = Math.round((samplePrice * deposit) / 100);

  return (
    <div className="space-y-8">
      {/* hours */}
      <section>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-2xl">Opening hours</h2>
          <button onClick={copyMonday} className="flex items-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
            <Copy size={14} /> Copy Monday to Tue–Sat
          </button>
        </div>
        <p className="mt-1 text-sm text-muted">Customers can only book inside these times. Bookings already made stay as they are.</p>

        <ul className="mt-5 divide-y divide-ink/5 rounded-2xl bg-white">
          {ORDER.map((dow) => {
            const h = hours.find((x) => x.dayOfWeek === dow)!;
            const bad = h.open && h.closeMin - h.openMin < 30;
            return (
              <li key={dow} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 md:grid-cols-[9rem_6rem_1fr] md:px-5">
                <span className="font-medium">{NAMES[dow]}</span>
                <label className="flex items-center gap-2 justify-self-end text-sm md:justify-self-start">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={h.open}
                    aria-label={`${NAMES[dow]} open`}
                    onClick={() => update(dow, { open: !h.open })}
                    className={`relative h-6 w-11 rounded-full transition ${h.open ? "bg-brand" : "bg-ink/15"}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${h.open ? "left-[22px]" : "left-0.5"}`} />
                  </button>
                  <span className={h.open ? "" : "text-muted"}>{h.open ? "Open" : "Closed"}</span>
                </label>
                <div className="col-span-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2 md:col-span-1">
                  <select aria-label={`${NAMES[dow]} opens`} className={select} disabled={!h.open} value={h.openMin} onChange={(e) => update(dow, { openMin: Number(e.target.value) })}>
                    {TIMES.slice(0, -1).map((m) => <option key={m} value={m}>{label(m)}</option>)}
                  </select>
                  <span className="text-sm text-muted">to</span>
                  <select aria-label={`${NAMES[dow]} closes`} className={`${select} ${bad ? "border-red-300" : ""}`} disabled={!h.open} value={h.closeMin} onChange={(e) => update(dow, { closeMin: Number(e.target.value) })}>
                    {TIMES.slice(1).map((m) => <option key={m} value={m}>{label(m)}</option>)}
                  </select>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* deposit */}
      <section>
        <h2 className="font-serif text-2xl">Deposit</h2>
        <p className="mt-1 text-sm text-muted">The part of the price a customer pays online to hold their slot. If they don&apos;t show up, you keep it.</p>
        <div className="mt-5 rounded-2xl bg-white p-5">
          <div className="flex items-center gap-4">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={deposit}
              onChange={(e) => {
                setMsg(null);
                setDeposit(Number(e.target.value));
              }}
              aria-label="Deposit percentage"
              className="flex-1 accent-[var(--color-brand)]"
            />
            <span className="w-14 text-right font-serif text-2xl">{deposit}%</span>
          </div>
          <p className="mt-3 text-sm text-muted">
            {deposit === 0
              ? "No deposit — customers book for free. You lose your protection against no-shows."
              : `On a ${naira(samplePrice)} service the customer pays ${naira(sampleDeposit)} now and ${naira(samplePrice - sampleDeposit)} at the shop.`}
          </p>
        </div>
      </section>

      {/* save bar */}
      <div className="sticky bottom-4 flex items-center justify-between gap-3 rounded-full bg-ink px-5 py-3 text-white shadow-lg">
        <p className={`text-sm ${msg ? (msg.ok ? "text-white" : "text-red-300") : "text-white/70"}`}>
          {msg ? (
            <span className="flex items-center gap-1.5">{msg.ok && <Check size={15} />}{msg.text}</span>
          ) : dirty ? "You have unsaved changes" : "All changes saved"}
        </p>
        <button
          onClick={save}
          disabled={pending || !dirty}
          className="flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-ink transition hover:bg-cream disabled:opacity-50"
        >
          {pending && <Loader2 size={15} className="animate-spin" />}
          Save
        </button>
      </div>
    </div>
  );
}
