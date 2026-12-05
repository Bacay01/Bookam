"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { CreditCard, Landmark, Lock, Loader2 } from "lucide-react";
import { naira } from "@/lib/format";
import { payDeposit } from "./actions";

type Props = {
  reference: string;
  amount: number;
  expiresAt: number;
  businessName: string;
  serviceName: string;
  when: string;
};

export default function PayPanel({ reference, amount, expiresAt, businessName, serviceName, when }: Props) {
  const router = useRouter();
  const [method, setMethod] = useState<"card" | "transfer">("card");
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)));
    const id = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, [expiresAt]);

  const pay = () => {
    setError("");
    startTransition(async () => {
      const res = await payDeposit(reference);
      if (res.ok) router.replace(`/booking/${reference}`);
      else setError(res.error);
    });
  };

  const mm = left === null ? "--" : String(Math.floor(left / 60)).padStart(2, "0");
  const ss = left === null ? "--" : String(left % 60).padStart(2, "0");

  return (
    <div className="mx-auto max-w-md px-6 pt-10 pb-16 md:pt-24">
      <div className="animate-rise overflow-hidden rounded-3xl bg-white shadow-[0_30px_60px_-25px_rgba(0,0,0,0.35)]">
        {/* header */}
        <div className="bg-ink p-6 text-white">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold tracking-wider">BOOKAM PAY</span>
            <span className="rounded-full bg-amber-400/20 px-2.5 py-1 font-semibold text-amber-300">TEST MODE</span>
          </div>
          <p className="mt-6 text-sm text-white/60">Deposit for {businessName}</p>
          <p className="mt-1 font-serif text-5xl">{naira(amount)}</p>
          <p className="mt-3 text-sm text-white/70">
            {serviceName} · {when}
          </p>
        </div>

        <div className="p-6">
          {/* method tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-full bg-sand p-1 text-sm">
            {(
              [
                ["card", "Card", CreditCard],
                ["transfer", "Transfer", Landmark],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setMethod(key)}
                className={`flex items-center justify-center gap-2 rounded-full py-2.5 font-medium transition ${
                  method === key ? "bg-white shadow-sm" : "text-muted"
                }`}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          {method === "card" ? (
            <div className="mt-5 animate-rise rounded-2xl bg-gradient-to-br from-brand to-brand-dark p-5 text-white shadow-lg transition duration-500 hover:-translate-y-1 hover:rotate-[-1deg]">
              <p className="text-xs uppercase tracking-widest text-white/60">Test card</p>
              <p className="mt-6 font-mono text-lg tracking-widest">4084 0840 8408 4081</p>
              <div className="mt-4 flex justify-between text-xs text-white/70">
                <span>EXP 12/30</span>
                <span>CVV 408</span>
              </div>
            </div>
          ) : (
            <div className="mt-5 animate-rise space-y-2 rounded-2xl bg-sand p-5 text-sm">
              <Row label="Bank" value="Bookam Test Bank" />
              <Row label="Account number" value="0123456789" mono />
              <Row label="Account name" value={`Bookam / ${businessName}`} />
              <Row label="Amount" value={naira(amount)} />
            </div>
          )}

          <p className="mt-4 text-center text-xs text-muted">
            Demo checkout — no real money moves. Slot held for{" "}
            <span className="font-semibold text-ink">
              {mm}:{ss}
            </span>
          </p>

          {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button
            onClick={pay}
            disabled={pending}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-medium text-white transition hover:bg-brand-dark disabled:opacity-70"
          >
            {pending ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Processing…
              </>
            ) : method === "card" ? (
              <>
                <Lock size={16} /> Pay {naira(amount)}
              </>
            ) : (
              "I've sent the money"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted">{label}</span>
      <span className={`text-right font-medium ${mono ? "font-mono tracking-wider" : ""}`}>{value}</span>
    </div>
  );
}
