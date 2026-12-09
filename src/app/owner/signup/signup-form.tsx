"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2, Plus, Sparkles, X } from "lucide-react";
import { CATEGORIES, SUGGESTED, type Category } from "@/lib/categories";
import { duration, naira } from "@/lib/format";
import { signUp } from "./actions";

const STEPS = ["Your account", "Your business", "Your services", "Hours & deposit"];
const DAYS = [
  { d: 1, l: "Mon" }, { d: 2, l: "Tue" }, { d: 3, l: "Wed" }, { d: 4, l: "Thu" }, { d: 5, l: "Fri" }, { d: 6, l: "Sat" }, { d: 0, l: "Sun" },
];
const TIMES = Array.from({ length: 41 }, (_, i) => 240 + i * 30); // 4:00 AM … midnight
const DURATIONS = Array.from({ length: 40 }, (_, i) => (i + 1) * 15);
const AREAS = ["Bodija", "Akobo", "Agodi", "Ring Road", "Challenge", "Dugbe", "Mokola", "Samonda", "Jericho", "Iwo Road", "Oluyole", "Apata", "Sango", "Ojoo", "Moniya", "UI"];

const time = (m: number) => (m === 1440 ? "Midnight" : `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, "0")} ${m >= 720 ? "PM" : "AM"}`);
const field =
  "mt-1.5 w-full rounded-xl border border-ink/10 bg-white px-4 py-3.5 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10";

type Service = { name: string; price: string; durationMins: number };

export default function SignupForm() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [showPw, setShowPw] = useState(false);

  const [account, setAccount] = useState({ name: "", email: "", password: "" });
  const [business, setBusiness] = useState({ name: "", category: "" as Category | "", area: "", city: "Ibadan", phone: "", tagline: "" });
  const [services, setServices] = useState<Service[]>([{ name: "", price: "", durationMins: 30 }]);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [openMin, setOpenMin] = useState(9 * 60);
  const [closeMin, setCloseMin] = useState(18 * 60);
  const [deposit, setDeposit] = useState(30);
  const [website, setWebsite] = useState(""); // honeypot

  const go = (to: number) => {
    setError("");
    setDir(to > step ? 1 : -1);
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // quick checks before moving on; the server checks everything again
  function check(): string | null {
    if (step === 0) {
      if (account.name.trim().length < 2) return "Enter your name";
      if (!/^\S+@\S+\.\S+$/.test(account.email.trim())) return "Enter a valid email";
      if (account.password.length < 8) return "Password must be at least 8 characters";
    }
    if (step === 1) {
      if (business.name.trim().length < 2) return "Enter your business name";
      if (!business.category) return "Pick a category";
      if (business.area.trim().length < 2) return "Enter your area, e.g. Bodija";
      if (!/^(\+?234|0)[789][01]\d{8}$/.test(business.phone.replace(/\s/g, ""))) return "Enter a valid Nigerian phone number";
    }
    if (step === 2) {
      if (services.some((s) => s.name.trim().length < 2)) return "Every service needs a name";
      if (services.some((s) => (Number(s.price) || 0) < 100)) return "Every service needs a price (at least ₦100)";
    }
    if (step === 3) {
      if (!days.length) return "Pick at least one day you're open";
      if (closeMin - openMin < 30) return "Closing time must be after opening time";
    }
    return null;
  }

  const next = () => {
    const problem = check();
    if (problem) return setError(problem);
    if (step < STEPS.length - 1) return go(step + 1);
    start(async () => {
      const res = await signUp({
        website,
        account,
        business: { ...business, phone: business.phone.replace(/\s/g, ""), category: business.category as Category },
        services: services.map((s) => ({ name: s.name, price: Number(s.price) || 0, durationMins: s.durationMins })),
        days,
        openMin,
        closeMin,
        depositPercent: deposit,
      });
      // success redirects to the dashboard; we only get here on an error
      if (res && !res.ok) {
        setDir(-1);
        setStep(res.step);
        setError(res.error);
      }
    });
  };

  const suggestions = business.category ? SUGGESTED[business.category] : [];
  const cheapest = Math.min(...services.map((s) => Number(s.price) || Infinity));
  const sample = Number.isFinite(cheapest) ? cheapest : 5000;

  return (
    <div>
      {/* progress */}
      <div className="flex gap-1.5" aria-hidden>
        {STEPS.map((_, i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
            <span className="block h-full bg-brand transition-[width] duration-500" style={{ width: i <= step ? "100%" : "0%" }} />
          </span>
        ))}
      </div>
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.2em] text-brand">
        Step {step + 1} of {STEPS.length}
      </p>
      <h1 className="mt-2 font-serif text-4xl">{STEPS[step]}</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
        className="mt-6"
        noValidate
      >
        {/* honeypot — hidden from people, bots fill it in */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />

        <div key={step} className={`space-y-4 ${dir > 0 ? "animate-step-in" : "animate-step-back"}`}>
            {step === 0 && (
              <>
                <p className="text-muted">You&apos;ll use this to sign in and see your bookings.</p>
                <label className="block">
                  <span className="text-sm font-medium">Your name</span>
                  <input className={field} autoComplete="name" value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Email</span>
                  <input className={field} type="email" autoComplete="email" value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Password</span>
                  <div className="relative">
                    <input
                      className={`${field} pr-12`}
                      type={showPw ? "text" : "password"}
                      autoComplete="new-password"
                      value={account.password}
                      onChange={(e) => setAccount({ ...account, password: e.target.value })}
                    />
                    <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"} className="absolute bottom-0 right-0 flex h-[52px] w-12 items-center justify-center text-muted hover:text-ink">
                      {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <span className="mt-1 block text-xs text-muted">At least 8 characters.</span>
                </label>
              </>
            )}

            {step === 1 && (
              <>
                <label className="block">
                  <span className="text-sm font-medium">Business name</span>
                  <input className={field} value={business.name} onChange={(e) => setBusiness({ ...business, name: e.target.value })} placeholder="e.g. Sharp Edge Barbers" />
                </label>
                <div>
                  <span className="text-sm font-medium">What do you do?</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setBusiness({ ...business, category: c })}
                        aria-pressed={business.category === c}
                        className={`rounded-full border px-4 py-2 text-sm transition ${business.category === c ? "border-ink bg-ink text-white" : "border-ink/10 bg-white hover:border-ink/30"}`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-sm font-medium">Area</span>
                    <input className={field} list="areas" value={business.area} onChange={(e) => setBusiness({ ...business, area: e.target.value })} placeholder="Bodija" />
                    <datalist id="areas">{AREAS.map((a) => <option key={a} value={a} />)}</datalist>
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium">City</span>
                    <input className={field} value={business.city} onChange={(e) => setBusiness({ ...business, city: e.target.value })} />
                  </label>
                </div>
                <label className="block">
                  <span className="text-sm font-medium">Phone (WhatsApp)</span>
                  <input className={field} type="tel" inputMode="tel" autoComplete="tel" value={business.phone} onChange={(e) => setBusiness({ ...business, phone: e.target.value })} placeholder="0803 123 4567" />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">
                    Tagline <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <input className={field} maxLength={80} value={business.tagline} onChange={(e) => setBusiness({ ...business, tagline: e.target.value })} placeholder="Clean cuts, no long waiting." />
                </label>
              </>
            )}

            {step === 2 && (
              <>
                <p className="text-muted">What customers can book. You can change these any time from your dashboard.</p>
                {suggestions.length > 0 && services.every((s) => !s.name && !s.price) && (
                  <button
                    type="button"
                    onClick={() => setServices(suggestions.map((s) => ({ name: s.name, price: String(s.price), durationMins: s.durationMins })))}
                    className="flex w-full items-center gap-2 rounded-2xl bg-brand/10 px-4 py-3 text-left text-sm text-brand transition hover:bg-brand/15"
                  >
                    <Sparkles size={16} /> Start with common {business.category.toLowerCase()} services — edit the prices after
                  </button>
                )}
                {services.map((s, i) => (
                  <div key={i} className="rounded-2xl bg-white p-4">
                    <div className="flex items-center gap-2">
                      <input
                        aria-label={`Service ${i + 1} name`}
                        className="w-full rounded-xl border border-ink/10 px-3 py-2.5 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10"
                        value={s.name}
                        placeholder="Service name"
                        onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                      />
                      {services.length > 1 && (
                        <button type="button" aria-label={`Remove service ${i + 1}`} onClick={() => setServices(services.filter((_, j) => j !== i))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
                          <X size={16} />
                        </button>
                      )}
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₦</span>
                        <input
                          aria-label={`Service ${i + 1} price`}
                          inputMode="numeric"
                          className="w-full rounded-xl border border-ink/10 py-2.5 pl-7 pr-3 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10"
                          value={s.price}
                          placeholder="Price"
                          onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, price: e.target.value.replace(/[^\d]/g, "") } : x)))}
                        />
                      </div>
                      <select
                        aria-label={`Service ${i + 1} duration`}
                        className="w-full rounded-xl border border-ink/10 bg-white px-3 py-2.5 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10"
                        value={s.durationMins}
                        onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, durationMins: Number(e.target.value) } : x)))}
                      >
                        {DURATIONS.map((m) => <option key={m} value={m}>{duration(m)}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
                {services.length < 20 && (
                  <button
                    type="button"
                    onClick={() => setServices([...services, { name: "", price: "", durationMins: 30 }])}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/15 py-3 text-sm text-muted transition hover:border-brand hover:text-ink"
                  >
                    <Plus size={16} /> Add another service
                  </button>
                )}
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <span className="text-sm font-medium">Days you&apos;re open</span>
                  <div className="mt-2 grid grid-cols-7 gap-1.5">
                    {DAYS.map(({ d, l }) => {
                      const on = days.includes(d);
                      return (
                        <button
                          type="button"
                          key={d}
                          aria-pressed={on}
                          onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                          className={`rounded-xl py-3 text-sm transition ${on ? "bg-ink text-white" : "bg-white text-muted hover:bg-sand"}`}
                        >
                          {l}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                  <label className="block">
                    <span className="text-sm font-medium">Opens</span>
                    <select className={field} value={openMin} onChange={(e) => setOpenMin(Number(e.target.value))}>
                      {TIMES.slice(0, -1).map((m) => <option key={m} value={m}>{time(m)}</option>)}
                    </select>
                  </label>
                  <span className="pb-4 text-sm text-muted">to</span>
                  <label className="block">
                    <span className="text-sm font-medium">Closes</span>
                    <select className={field} value={closeMin} onChange={(e) => setCloseMin(Number(e.target.value))}>
                      {TIMES.slice(1).map((m) => <option key={m} value={m}>{time(m)}</option>)}
                    </select>
                  </label>
                </div>
                <p className="text-xs text-muted">Different hours on some days? Set them one by one later in Hours &amp; deposit.</p>

                <div className="rounded-2xl bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Deposit to book</span>
                    <span className="font-serif text-2xl">{deposit}%</span>
                  </div>
                  <input type="range" min={0} max={100} step={5} value={deposit} onChange={(e) => setDeposit(Number(e.target.value))} aria-label="Deposit percentage" className="mt-3 w-full accent-[var(--color-brand)]" />
                  <p className="mt-2 text-sm text-muted">
                    {deposit === 0
                      ? "Customers book for free — no protection against no-shows."
                      : `On a ${naira(sample)} service they pay ${naira(Math.round((sample * deposit) / 100))} to book. If they don't show up, you keep it.`}
                  </p>
                </div>
              </>
            )}
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-8 flex items-center gap-3">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} aria-label="Back" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-ink/10 text-muted transition hover:text-ink">
              <ArrowLeft size={18} />
            </button>
          )}
          <button disabled={pending} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-ink font-medium text-white transition hover:bg-brand disabled:opacity-60">
            {pending && <Loader2 size={18} className="animate-spin" />}
            {step < STEPS.length - 1 ? "Continue" : pending ? "Creating your page…" : "Create my booking page"}
          </button>
        </div>
      </form>
    </div>
  );
}
