// Owner sign-in: scrypt password hashes and a signed, httpOnly session cookie.
// Uses only Node's built-in crypto — no auth library needed.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
export { hashPassword, verifyPassword, verifyAgainstDummy } from "@/lib/password";

/* ---------- session cookie ---------- */

const COOKIE = "bookam_owner";
const SESSION_DAYS = 7;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET is missing or too short — add a long random string to .env");
  return s;
}

const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

function makeToken(ownerId: string) {
  const payload = Buffer.from(JSON.stringify({ sub: ownerId, exp: Date.now() + SESSION_DAYS * 86_400_000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof sub === "string" && typeof exp === "number" && exp > Date.now() ? sub : null;
  } catch {
    return null;
  }
}

export async function startSession(ownerId: string) {
  (await cookies()).set(COOKIE, makeToken(ownerId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in owner and their business, or null. */
export async function currentOwner() {
  await connection(); // per-request: reads the clock to check expiry
  const id = readToken((await cookies()).get(COOKIE)?.value);
  if (!id) return null;
  return prisma.owner.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, business: true },
  });
}

/** Use at the top of any owner-only page or action. */
export async function requireOwner() {
  const owner = await currentOwner();
  if (!owner) redirect("/owner/login");
  return owner;
}
