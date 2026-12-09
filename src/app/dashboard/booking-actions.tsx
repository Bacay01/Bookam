"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, RotateCcw, UserX } from "lucide-react";
import { updateBooking, type Move } from "./actions";

type Props = { id: string; status: string; started: boolean };

export default function BookingActions({ id, status, started }: Props) {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<Move | null>(null);
  const [error, setError] = useState("");

  const run = (move: Move) => {
    setBusy(move);
    setError("");
    start(async () => {
      const res = await updateBooking(id, move);
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      setBusy(null);
    });
  };

  const spin = (m: Move) => pending && busy === m;

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex gap-2">
        {status === "CONFIRMED" && (
          <>
            <button
              onClick={() => run("noShow")}
              disabled={pending || !started}
              title={started ? "Customer didn't come — deposit is kept" : "Available once the start time passes"}
              className="flex items-center gap-1.5 rounded-full border border-ink/10 px-3.5 py-2 text-sm text-muted transition hover:border-red-300 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {spin("noShow") ? <Loader2 size={15} className="animate-spin" /> : <UserX size={15} />}
              No-show
            </button>
            <button
              onClick={() => run("arrived")}
              disabled={pending}
              className="flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-sm font-medium text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {spin("arrived") ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
              Arrived
            </button>
          </>
        )}
        {(status === "COMPLETED" || status === "NO_SHOW") && (
          <button
            onClick={() => run("undo")}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted transition hover:bg-sand hover:text-ink disabled:opacity-60"
          >
            {spin("undo") ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
            Undo
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
