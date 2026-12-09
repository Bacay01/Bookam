import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentOwner } from "@/lib/auth";
import { photos } from "@/lib/photos";
import SignupForm from "./signup-form";

export const metadata = { title: "List your business — Bookam" };

async function SignupContent() {
  if (await currentOwner()) redirect("/dashboard");
  return <SignupForm />;
}

export default function SignupPage() {
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <div className="relative hidden overflow-hidden md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos.heroBraiding} alt="" className="absolute inset-0 h-full w-full animate-kenburns object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="font-serif text-4xl leading-tight">No more &ldquo;are you free on Saturday?&rdquo; DMs.</p>
          <ul className="mt-5 space-y-2 text-white/80">
            <li>• Your own booking page in 3 minutes</li>
            <li>• Customers pick a free time and pay a deposit</li>
            <li>• No-shows still pay</li>
          </ul>
        </div>
      </div>

      <div className="px-6 pt-10 pb-12 md:px-16 md:pt-28">
        <div className="mx-auto w-full max-w-md animate-rise">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-sand" />}>
            <SignupContent />
          </Suspense>
          <p className="mt-8 text-center text-sm text-muted">
            Already on Bookam?{" "}
            <Link href="/owner/login" className="font-medium text-ink underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
