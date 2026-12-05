"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, Clock } from "lucide-react";
import { naira, duration } from "@/lib/format";
import type { Slot } from "@/lib/slots";
import { createBooking } from "./actions";

type Day = { date: string; weekday: string; day: number; month: string; open: boolean };

type Props = {
  business: { slug: string; name: string; depositPercent: number };
  service: { id: string; name: string; price: number; durationMins: number };
  deposit: number;
  days: Day[];
};

export default function BookingFlow({ business, service, deposit, days }: Props) {
  const router = useRouter();
  const firstOpen = days.find((d) => d.open)?.date ?? days[0].date;

  const [date, setDate] = useState(firstOpen);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [step, setStep] = useState<"time" | "details">("time");
  const [form, setForm] = useState({ name: "", phone: "", email: "", note: "" });
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/slots?service=${service.id}&date=${date}`)
      .then((r) => r.json())
      .then((data) => !cancelled && setSlots(data.slots ?? []))
      .catch(() => !cancelled && setSlots([]));
    return () => {
      cancelled = true;
    };
  }, [date, service.id]);

  const pickDate = (d: string) => {
    setDate(d);
    setSlots(null);
    setMinutes(null);
  };

  const selectedDay = days.find((d) => d.date === date)!;
  const selectedSlot = slots?.find((s) => s.minutes === minutes);
  const whenText = selectedSlot ? `${selectedDay.weekday} ${selectedDay.day} ${selectedDay.month} · ${selectedSlot.label}` : "";

  const submit = () => {
    if (minutes === null) return;
    setError("");
    startTransition(async () => {
      const res = await createBooking({ serviceId: service.id, date, minutes, ...form });
      if (res.ok) router.push(`/booking/${res.reference}`);
      else setError(res.error);
    });
  };

  return (
    <div className="mx-auto max-w-xl pb-36 md:pt-20">
      <header className="flex items-center gap-3 px-6 pt-6">
        <button
          onClick={() => (step === "details" ? setStep("time") : router.push(`/b/${business.slug}`))}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white"
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>
        <p className="text-sm text-muted">{business.name}</p>
      </header>

      <section className="mt-6 px-6">
        <h1 key={step} className="animate-rise font-serif text-3xl leading-tight">
          {step === "time" ? (
            <>Pick a <em className="text-brand">time</em></>
          ) : (
            <>Your <em className="text-brand">details</em></>
          )}
        </h1>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-white p-4">
          <div>
            <p className="font-medium">{service.name}</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted">
              <Clock size={12} /> {duration(service.durationMins)}
            </p>
          </div>
          <p className="font-serif text-lg">{naira(service.price)}</p>
        </div>
      </section>

      {step === "time" && (
        <>
          <div className="mt-6 flex gap-2 overflow-x-auto px-6 pb-2 [scrollbar-width:none]">
            {days.map((d, i) => {
              const active = d.date === date;
              return (
                <button
                  key={d.date}
                  disabled={!d.open}
                  onClick={() => pickDate(d.date)}
                  style={{ animationDelay: `${i * 35}ms` }}
                  className={`flex w-16 shrink-0 animate-rise flex-col items-center rounded-2xl py-3 transition ${
                    active ? "bg-brand text-white" : "bg-white"
                  } disabled:opacity-35`}
                >
                  <span className={`text-[11px] uppercase ${active ? "text-white/80" : "text-muted"}`}>{d.weekday}</span>
                  <span className="font-serif text-xl">{d.day}</span>
                  <span className={`text-[11px] ${active ? "text-white/80" : "text-muted"}`}>{d.open ? d.month : "Closed"}</span>
                </button>
              );
            })}
          </div>

          <section className="mt-6 px-6">
            {slots === null ? (
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded-xl bg-sand" />
                ))}
              </div>
            ) : slots.filter((s) => s.available).length === 0 ? (
              <p className="rounded-2xl bg-white p-6 text-center text-sm text-muted">
                No open slots this day. Try another date.
              </p>
            ) : (
              <div key={date} className="grid grid-cols-3 gap-2">
                {slots.map((s, i) => (
                  <button
                    key={s.minutes}
                    style={{ animationDelay: `${i * 22}ms` }}
                    disabled={!s.available}
                    onClick={() => setMinutes(s.minutes)}
                    className={`h-12 animate-rise rounded-xl text-sm font-medium transition active:scale-95 ${
                      minutes === s.minutes
                        ? "bg-ink text-white"
                        : "bg-white disabled:bg-transparent disabled:text-muted/50 disabled:line-through"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {step === "details" && (
        <section className="mt-6 animate-rise space-y-3 px-6">
          <Field label="Full name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Amara Okafor" />
          <Field label="Phone number" type="tel" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="0803 000 0000" />
          <Field label="Email (optional)" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="you@email.com" />
          <Field label="Note (optional)" value={form.note} onChange={(v) => setForm({ ...form, note: v })} placeholder="Anything they should know?" />

          <div className="mt-6 space-y-2 rounded-2xl bg-white p-4 text-sm">
            <Row label="When" value={whenText} />
            <Row label="Service total" value={naira(service.price)} />
            <Row label={`Deposit now (${business.depositPercent}%)`} value={naira(deposit)} strong />
            <Row label="Balance at the shop" value={naira(service.price - deposit)} />
          </div>

          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-xl md:bottom-6 md:rounded-3xl md:border md:shadow-lg border-t border-ink/5 bg-cream/95 px-6 pb-8 pt-4 backdrop-blur md:pb-5">
        {step === "time" ? (
          <button
            disabled={minutes === null}
            onClick={() => setStep("details")}
            className="w-full rounded-full bg-brand py-4 font-medium text-white disabled:opacity-40"
          >
            {selectedSlot ? `Continue · ${whenText}` : "Choose a time"}
          </button>
        ) : (
          <button
            disabled={pending}
            onClick={submit}
            className="w-full rounded-full bg-brand py-4 font-medium text-white disabled:opacity-60"
          >
            {pending ? "Reserving…" : `Reserve slot · ${naira(deposit)} deposit`}
          </button>
        )}
        <Link href={`/b/${business.slug}`} className="mt-3 block text-center text-xs text-muted">
          Cancel
        </Link>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block rounded-2xl bg-white px-4 py-3">
      <span className="text-[11px] uppercase tracking-wider text-muted">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full bg-transparent text-base outline-none placeholder:text-muted/50"
      />
    </label>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">{label}</span>
      <span className={strong ? "font-semibold text-brand" : ""}>{value}</span>
    </div>
  );
}
