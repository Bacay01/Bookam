"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, PartyPopper, X } from "lucide-react";

// Shown once after sign-up: the owner's booking link, ready to share.
export default function Welcome({ url, name }: { url: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(true);

  if (!open) return null;

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const share = `Book your next appointment at ${name} here — pick a time and pay a small deposit to hold it: ${url}`;

  return (
    <div className="relative mt-6 animate-rise overflow-hidden rounded-3xl bg-brand p-6 text-white md:p-8">
      <button onClick={() => setOpen(false)} aria-label="Close" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
        <X size={18} />
      </button>
      <PartyPopper size={28} />
      <h2 className="mt-3 font-serif text-3xl">Your booking page is live</h2>
      <p className="mt-1 max-w-lg text-white/80">Put this link in your Instagram bio and WhatsApp status. Customers pick a time and pay a deposit — bookings show up here.</p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <code className="flex-1 truncate rounded-full bg-white/15 px-5 py-3 text-sm">{url}</code>
        <button onClick={copy} className="flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-medium text-ink transition hover:bg-cream">
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy link"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(share)}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm font-medium transition hover:bg-white/10"
        >
          <MessageCircle size={16} /> Share on WhatsApp
        </a>
      </div>
    </div>
  );
}
