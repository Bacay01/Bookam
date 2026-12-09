# Bookam

**Book your slot. Skip the queue.**

Bookam is a booking app for Nigerian small businesses — barbers, salons, makeup artists, tailors. Customers pick a service, choose a free time slot and pay a small deposit to hold it. No more _"are you free Saturday?"_ DMs, and no-shows still pay.

> Portfolio project by **Samuel "Bacay" Bakare**. The businesses in the demo (Fade Republic, Glow by Tolu) are fictional, and payments run in **test mode** — no real money moves.


## Screenshots

| Home | Business page | Pick a time | Confirmed |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/home-mobile.png" width="200" alt="Home screen with photo hero" /> | <img src="docs/screenshots/business-mobile.png" width="200" alt="Fade Republic business page" /> | <img src="docs/screenshots/book-mobile.png" width="200" alt="Slot picker" /> | <img src="docs/screenshots/confirmed-mobile.png" width="200" alt="Booking confirmed" /> |

<img src="docs/screenshots/home-desktop.png" alt="Bookam home on desktop" />
<img src="docs/screenshots/business-desktop.png" alt="Business page on desktop" />

Regenerate them any time with `npm run screenshots` while the app is running (uses your installed Chrome).

---

## Features

- **Business pages** — each shop gets its own page (`/b/[slug]`) with cover photo, services, prices, durations and deposit %.
- **Live slot picker** — free times are worked out from opening hours, existing bookings and the service length. Each staff member counts as one chair, so a 2-barber shop can take 2 customers at once. Past slots and anything less than 30 minutes away are blocked. All times are Lagos time (WAT).
- **Booking with slot hold** — a new booking holds the slot for 15 minutes while the customer pays. The server re-checks availability before saving, so two people can't grab the same slot.
- **Deposits (Bookam Pay)** — simulated checkout with card or bank-transfer options and a hold countdown. Built so Paystack can replace it in one file.
- **Confirmation page** — booking reference, time, deposit paid and balance due at the shop.
- **Motion** — splash screen that melts into a photo hero, parallax, scroll reveals, a services marquee, count-up stats and staggered slot grids. Respects `prefers-reduced-motion`.
- **Responsive** — designed phone-first, with proper desktop layouts.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Styling | Tailwind CSS v4, Fraunces + Inter (next/font), lucide-react icons |
| Database | PostgreSQL on Neon, Prisma 6 with the Neon serverless driver adapter |
| Validation | Zod |
| Dates | date-fns, custom Africa/Lagos time helpers |

## List your business

New owners sign up at `/owner/signup` in four short steps — account, business, services (with suggested starters per category), and hours & deposit. Bookam creates the business, services, opening hours and the owner as the first staff member in one go, gives it a URL from its name (`/b/sharp-edge-barbers`), signs the owner in and shows their booking link ready to copy or share on WhatsApp. A hidden honeypot field turns away simple bots.

## Owner dashboard

Business owners sign in at `/owner/login` and land on `/dashboard`:

- **Today at a glance** — bookings, deposits paid, balance still to collect at the shop, and no-shows.
- **Any day** — a 7-day strip (with a dot on days that have bookings) plus previous/next.
- **Mark arrived / no-show** — one tap, with undo. A no-show can only be marked once the start time has passed, and the deposit is kept.
- **Call or WhatsApp** — each booking has a call button and a WhatsApp button with a reminder message already written.
- **Services** (`/dashboard/services`) — add, edit, hide or delete services; change prices and how long they take. A service with bookings can only be hidden, so old bookings keep their details.
- **Hours & deposit** (`/dashboard/settings`) — opening hours for each weekday and the deposit %. Changes show on the booking page and slot picker straight away.

Demo logins (from the seed): `owner@faderepublic.test` and `tolu@glowbytolu.test`, password `bookam-demo`.

**Security:** passwords are hashed with scrypt; the session is an HMAC-signed, httpOnly, SameSite=Lax cookie (secure in production) that lasts 7 days. Every dashboard action checks the booking belongs to the signed-in owner. Five wrong passwords lock that email for 10 minutes. Needs `AUTH_SECRET` in `.env`.

## How booking works

```
Customer                         Server
--------                         ------
Pick service ──────────────────► /b/[slug]
Pick day ──── GET /api/slots ──► getSlots(): opening hours − overlapping bookings (per staff)
Pick time + details ─ action ──► createBooking(): validate (zod) → re-check slot → save PENDING
Pay deposit ───────── action ──► payDeposit(): hold still valid? → CONFIRMED + paidAt
```

Unpaid `PENDING` bookings stop blocking a slot after 15 minutes.

## Project structure

```
prisma/
  schema.prisma        # Business, Service, Staff, OpeningHour, Booking
  seed.ts              # demo businesses + services
public/images/         # photos (Unsplash, free licence)
src/
  app/
    page.tsx                    # home: splash, hero slideshow, business cards
    b/[slug]/page.tsx           # business page
    b/[slug]/book/              # slot picker + details form + createBooking action
    pay/[reference]/            # Bookam Pay checkout + payDeposit action
    booking/[reference]/        # confirmation page
    api/slots/route.ts          # free slots for a service + date
  components/                   # navbar, hero, motion (reveal, parallax, count-up, marquee)
  lib/
    prisma.ts                   # Prisma client (Neon adapter)
    data.ts                     # cached reads ("use cache")
    slots.ts                    # slot + timezone logic
    format.ts, photos.ts
```

## Getting started

**Requirements:** Node 20+, a free [Neon](https://neon.tech) Postgres database.

```bash
git clone https://github.com/Bacay01/Bookam.git
cd Bookam
npm install
cp .env.example .env      # then paste your Neon connection strings
```

`.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.neon.tech/neondb?sslmode=require"
DATABASE_URL_POOLED="postgresql://USER:PASSWORD@ep-xxxx-pooler.neon.tech/neondb?sslmode=require"
AUTH_SECRET="any-long-random-string"
```

Create the tables, add demo data and run:

```bash
npx prisma migrate dev     # needs port 5432 open (some hotspots block it)
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> If `migrate` can't reach the database on your network, the app itself still works — it connects over port 443 through Neon's serverless driver. Run migrations from a different network, or paste the SQL from `npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script` into Neon's SQL Editor.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint |
| `npx prisma db seed` | Reset demo businesses and clear bookings |
| `npx prisma studio` | Browse the database in your browser |
| `npm run screenshots` | Re-take the README screenshots (app must be running) |

## Deploying (Vercel)

1. Import the repo on Vercel.
2. Add `DATABASE_URL`, `DATABASE_URL_POOLED` and `AUTH_SECRET` under **Settings → Environment Variables**.
3. Deploy. Vercel's default region (US East) sits close to Neon's US East databases, so queries are fast.

## Roadmap

- [x] Business owner login + dashboard (today's bookings, mark arrived / no-show)
- [x] Edit services, prices and opening hours (+ deposit %)
- [ ] Real Paystack payments + webhook
- [ ] WhatsApp / email reminders the day before
- [x] Business sign-up ("List your business")

## Credits

Photos from [Unsplash](https://unsplash.com) (free licence), stored in `public/images`.

---

Built by **Samuel "Bacay" Bakare** — full-stack developer, Ibadan 🇳🇬 · GitHub [@Bacay01](https://github.com/Bacay01)
