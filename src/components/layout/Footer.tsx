import Link from "next/link";
import { Building2, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white">
                <Building2 className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Rentify
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              A Trust-First rental marketplace and operations ecosystem inspired
              by NoBroker, Airbnb, and Razorpay — eliminating fake listings,
              brokerage fees, and maintenance black holes.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              Every listing passes a physical field audit before going live
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Marketplace
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/properties" className="hover:text-rose-600">
                  Browse Verified Homes
                </Link>
              </li>
              <li>
                <Link href="/properties?city=Mumbai" className="hover:text-rose-600">
                  Rent in Mumbai
                </Link>
              </li>
              <li>
                <Link href="/properties?city=Bengaluru" className="hover:text-rose-600">
                  Rent in Bengaluru
                </Link>
              </li>
              <li>
                <Link href="/properties?city=Pune" className="hover:text-rose-600">
                  Rent in Pune
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Ecosystem
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/login" className="hover:text-rose-600">
                  Role Portals & Demo Login
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-rose-600">
                  Operations Workspace
                </Link>
              </li>
              <li>
                <Link href="/payments" className="hover:text-rose-600">
                  Rent Ledger & Receipts
                </Link>
              </li>
              <li>
                <Link href="/lease" className="hover:text-rose-600">
                  Digital Lease Agreement
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Rentify Ecosystem · Built on Next.js App Router</p>
          <p>Unified Full-Stack Next.js App Router + SQLite + Server-Sent Events</p>
        </div>
      </div>
    </footer>
  );
}
