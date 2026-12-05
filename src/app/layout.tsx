import type { Metadata } from "next";
import { Suspense } from "react";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/navbar";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Bookam — Book your next appointment",
  description: "Bookings and deposits for Nigerian small businesses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>
        <main className="min-h-dvh">
          <Suspense fallback={<div className="p-6 text-sm text-muted">Loading…</div>}>{children}</Suspense>
        </main>
      </body>
    </html>
  );
}
