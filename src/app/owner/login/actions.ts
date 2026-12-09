"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { startSession, verifyAgainstDummy, verifyPassword } from "@/lib/auth";

export type LoginState = { error?: string; email?: string };

const schema = z.object({
  email: z.email("Enter your email").transform((e) => e.trim().toLowerCase()),
  password: z.string().min(1, "Enter your password"),
});

// Simple brake on password guessing: 5 wrong tries per email locks it for 10 minutes.
// (Kept in memory — good enough for one server; move to the database if you scale out.)
const failures = new Map<string, { count: number; until: number }>();
const MAX_TRIES = 5;
const LOCK_MS = 10 * 60_000;

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: form.get("email"), password: form.get("password") });
  const rawEmail = String(form.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: rawEmail };
  const { email, password } = parsed.data;

  const f = failures.get(email);
  if (f && f.count >= MAX_TRIES && f.until > Date.now()) {
    return { error: "Too many wrong tries. Wait 10 minutes and try again.", email };
  }

  const owner = await prisma.owner.findUnique({ where: { email } });
  const ok = owner ? await verifyPassword(password, owner.passwordHash) : await verifyAgainstDummy(password);

  if (!owner || !ok) {
    const count = f && f.until > Date.now() ? f.count + 1 : 1;
    failures.set(email, { count, until: Date.now() + LOCK_MS });
    return { error: "That email and password don't match.", email };
  }

  failures.delete(email);
  await startSession(owner.id);
  redirect("/dashboard");
}
