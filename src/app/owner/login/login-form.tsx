"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { login, type LoginState } from "./actions";

export default function LoginForm({ demo }: { demo: { email: string; password: string } | null }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState(state.email ?? "");
  const [password, setPassword] = useState("");

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-ink/10 bg-white px-4 py-3.5 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium">Password</span>
        <div className="relative mt-1.5">
          <input
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-ink/10 bg-white px-4 py-3.5 pr-12 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </label>

      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-ink py-4 font-medium text-white transition hover:bg-brand disabled:opacity-60"
      >
        {pending && <Loader2 size={18} className="animate-spin" />}
        {pending ? "Signing in…" : "Sign in"}
      </button>

      {demo && (
        <button
          type="button"
          onClick={() => {
            setEmail(demo.email);
            setPassword(demo.password);
          }}
          className="w-full rounded-2xl border border-dashed border-ink/15 px-4 py-3 text-left text-sm text-muted transition hover:border-brand hover:text-ink"
        >
          <span className="font-medium text-ink">Trying the demo?</span> Tap to fill in the Fade Republic owner login.
        </button>
      )}
    </form>
  );
}
