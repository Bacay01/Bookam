import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentOwner } from "@/lib/auth";
import { photos } from "@/lib/photos";
import LoginForm from "./login-form";

export const metadata = { title: "Owner sign in — Bookam" };

// Demo owners come from prisma/seed.ts. Set SHOW_DEMO_LOGIN=false to hide the hint.
const DEMO = process.env.SHOW_DEMO_LOGIN === "false" ? null : { email: "owner@faderepublic.test", password: "bookam-demo" };

async function LoginContent() {
  if (await currentOwner()) redirect("/dashboard");
  return <LoginForm demo={DEMO} />;
}

export default function OwnerLoginPage() {
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <div className="relative hidden overflow-hidden md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos.fadeCover} alt="" className="absolute inset-0 h-full w-full animate-kenburns object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="font-serif text-4xl leading-tight">Your day, sorted before the first customer walks in.</p>
          <p className="mt-3 max-w-sm text-white/75">See today&apos;s bookings, who has paid a deposit, and who didn&apos;t show.</p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 pt-16 pb-10 md:px-16 md:pt-24">
        <div className="mx-auto w-full max-w-sm animate-rise">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand">For business owners</p>
          <h1 className="mt-3 font-serif text-4xl">Welcome back</h1>
          <p className="mt-2 text-muted">Sign in to see your bookings.</p>
          <div className="mt-8">
            <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-sand" />}>
              <LoginContent />
            </Suspense>
          </div>
          <p className="mt-8 text-center text-sm text-muted">
            New to Bookam?{" "}
            <Link href="/owner/signup" className="font-medium text-ink underline-offset-4 hover:underline">
              List your business
            </Link>
          </p>
          <p className="mt-2 text-center text-sm text-muted">
            Booking an appointment?{" "}
            <Link href="/#businesses" className="font-medium text-ink underline-offset-4 hover:underline">
              Find a business
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
