import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { logout } from "./actions";

type Tab = "bookings" | "services" | "settings";

const TABS: { id: Tab; href: string; label: string }[] = [
  { id: "bookings", href: "/dashboard", label: "Bookings" },
  { id: "services", href: "/dashboard/services", label: "Services" },
  { id: "settings", href: "/dashboard/settings", label: "Hours & deposit" },
];

type Props = {
  active: Tab;
  owner: { name: string; business: { name: string; slug: string; category: string; area: string } };
};

export default function OwnerHeader({ active, owner }: Props) {
  const biz = owner.business;
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="animate-rise">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand">{biz.category} · {biz.area}</p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl">{biz.name}</h1>
          <p className="mt-1 text-sm text-muted">Signed in as {owner.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/b/${biz.slug}`}
            className="hidden items-center gap-1.5 rounded-full border border-ink/10 px-4 py-2 text-sm text-muted transition hover:text-ink sm:flex"
          >
            Booking page <ExternalLink size={14} />
          </Link>
          <form action={logout}>
            <button className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted transition hover:bg-sand hover:text-ink">
              <LogOut size={15} /> Sign out
            </button>
          </form>
        </div>
      </div>

      <nav className="mt-6 flex gap-1 overflow-x-auto rounded-full bg-sand p-1 [scrollbar-width:none]" aria-label="Dashboard">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            aria-current={t.id === active ? "page" : undefined}
            className={`shrink-0 flex-1 whitespace-nowrap rounded-full px-4 py-2 text-center text-sm transition ${
              t.id === active ? "bg-white font-medium text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
