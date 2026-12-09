"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { duration, naira } from "@/lib/format";
import { deleteService, saveService, type ServiceInput } from "./actions";

export type ServiceRow = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  durationMins: number;
  isActive: boolean;
  bookings: number;
};

const DURATIONS = Array.from({ length: 40 }, (_, i) => (i + 1) * 15); // 15 mins … 10 hours

const input =
  "mt-1.5 w-full rounded-xl border border-ink/10 bg-white px-4 py-3 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10";

function ServiceForm({
  initial,
  deposit,
  onDone,
}: {
  initial?: ServiceRow;
  deposit: number;
  onDone: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    price: initial ? String(initial.price) : "",
    durationMins: initial?.durationMins ?? 30,
  });
  const set = (k: keyof typeof form, v: string | number) => setForm((f) => ({ ...f, [k]: v }));
  const price = Number(form.price.replace(/[^\d]/g, "")) || 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const payload: ServiceInput = {
      id: initial?.id,
      name: form.name,
      description: form.description,
      price,
      durationMins: Number(form.durationMins),
      isActive: initial?.isActive ?? true,
    };
    start(async () => {
      const res = await saveService(payload);
      if (res.ok) onDone();
      else setError(res.error);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-5 ring-2 ring-brand/15">
      <label className="block">
        <span className="text-sm font-medium">Service name</span>
        <input className={input} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Skin fade" autoFocus />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-sm font-medium">Price (₦)</span>
          <input
            className={input}
            inputMode="numeric"
            value={form.price}
            onChange={(e) => set("price", e.target.value.replace(/[^\d]/g, ""))}
            placeholder="5000"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">How long</span>
          <select className={input} value={form.durationMins} onChange={(e) => set("durationMins", Number(e.target.value))}>
            {DURATIONS.map((m) => (
              <option key={m} value={m}>
                {duration(m)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {price > 0 && (
        <p className="-mt-1 text-xs text-muted">
          Customers pay {naira(Math.round((price * deposit) / 100))} deposit to book ({deposit}%), and {naira(price - Math.round((price * deposit) / 100))} at the shop.
        </p>
      )}
      <label className="block">
        <span className="text-sm font-medium">
          Description <span className="font-normal text-muted">(optional)</span>
        </span>
        <textarea
          className={`${input} resize-none`}
          rows={2}
          maxLength={200}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="What's included"
        />
      </label>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onDone} className="rounded-full px-4 py-2.5 text-sm text-muted transition hover:bg-sand hover:text-ink">
          Cancel
        </button>
        <button disabled={pending} className="flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand disabled:opacity-60">
          {pending && <Loader2 size={15} className="animate-spin" />}
          {initial ? "Save changes" : "Add service"}
        </button>
      </div>
    </form>
  );
}

function ServiceCard({ s, deposit, onEdit }: { s: ServiceRow; deposit: number; onEdit: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const toggle = () =>
    start(async () => {
      setError("");
      const res = await saveService({ ...s, description: s.description ?? "", isActive: !s.isActive });
      if (!res.ok) setError(res.error);
    });

  const remove = () => {
    if (!confirm(`Delete "${s.name}"? This can't be undone.`)) return;
    start(async () => {
      setError("");
      const res = await deleteService(s.id);
      if (!res.ok) setError(res.error);
    });
  };

  return (
    <div className={`rounded-2xl bg-white p-4 transition md:p-5 ${s.isActive ? "" : "opacity-60"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{s.name}</p>
            {!s.isActive && <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs text-muted">Hidden</span>}
          </div>
          <p className="mt-0.5 text-sm text-muted">
            {naira(s.price)} · {duration(s.durationMins)} · {naira(Math.round((s.price * deposit) / 100))} deposit
          </p>
          {s.description && <p className="mt-1 text-sm text-muted">{s.description}</p>}
          <p className="mt-1 text-xs text-muted">{s.bookings === 0 ? "No bookings yet" : `${s.bookings} booking${s.bookings === 1 ? "" : "s"}`}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {pending && <Loader2 size={16} className="mr-1 animate-spin text-muted" />}
          <button onClick={onEdit} disabled={pending} aria-label={`Edit ${s.name}`} className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink">
            <Pencil size={16} />
          </button>
          <button
            onClick={toggle}
            disabled={pending}
            aria-label={s.isActive ? `Hide ${s.name} from booking page` : `Show ${s.name} on booking page`}
            title={s.isActive ? "Hide from booking page" : "Show on booking page"}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink"
          >
            {s.isActive ? <Eye size={16} /> : <EyeOff size={16} />}
          </button>
          <button onClick={remove} disabled={pending} aria-label={`Delete ${s.name}`} className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-red-50 hover:text-red-700">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export default function ServiceEditor({ services, deposit }: { services: ServiceRow[]; deposit: number }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);

  return (
    <div className="space-y-3">
      {editing === "new" ? (
        <ServiceForm deposit={deposit} onDone={() => setEditing(null)} />
      ) : (
        <button
          onClick={() => setEditing("new")}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/15 py-4 text-sm font-medium text-muted transition hover:border-brand hover:text-ink"
        >
          <Plus size={16} /> Add a service
        </button>
      )}

      {services.map((s) =>
        editing === s.id ? (
          <ServiceForm key={s.id} initial={s} deposit={deposit} onDone={() => setEditing(null)} />
        ) : (
          <ServiceCard key={s.id} s={s} deposit={deposit} onEdit={() => setEditing(s.id)} />
        ),
      )}
    </div>
  );
}
