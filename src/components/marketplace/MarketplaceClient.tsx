"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Building,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Home as HomeIcon,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { propertiesApi } from "@/lib/api";
import { DEMO_PROPERTIES } from "@/lib/demo-data";
import { ROLE_META, formatINR } from "@/lib/format";
import { Property, UserRole } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { HeroSearchBar } from "./HeroSearchBar";
import { PropertyCard } from "./PropertyCard";

type CategoryKey = "ALL" | "VERIFIED" | "APARTMENT" | "VILLA" | "STUDIO" | "BUDGET";

const CATEGORIES: Array<{
  key: CategoryKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "ALL", label: "All Homes", icon: Layers },
  { key: "VERIFIED", label: "Inspector Verified", icon: ShieldCheck },
  { key: "APARTMENT", label: "Apartments", icon: Building },
  { key: "VILLA", label: "Villas", icon: HomeIcon },
  { key: "STUDIO", label: "Smart Studios", icon: Sparkles },
  { key: "BUDGET", label: "Under ₹30,000", icon: BadgeCheck },
];

const ROLE_ORDER: UserRole[] = [
  "RENTER",
  "OWNER",
  "INSPECTOR",
  "SERVICE",
  "ADMIN",
];

export function MarketplaceClient() {
  const router = useRouter();
  const { loginAsDemoRole } = useAuth();
  const [properties, setProperties] = useState<Property[]>(DEMO_PROPERTIES);
  const [usingLiveApi, setUsingLiveApi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<CategoryKey>("ALL");
  const [activeRoleTab, setActiveRoleTab] = useState<UserRole>("RENTER");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const data = await propertiesApi.list();
        if (mounted && Array.isArray(data) && data.length > 0) {
          setProperties(data);
          setUsingLiveApi(true);
        }
      } catch {
        // Keep DEMO_PROPERTIES gracefully when backend is offline
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredProperties = useMemo(() => {
    return properties.filter((p) => {
      if (category === "VERIFIED") {
        return p.isAvailable || p.status === "AVAILABLE" || p.status === "INSPECTED";
      }
      if (category === "APARTMENT") return p.type === "APARTMENT";
      if (category === "VILLA") return p.type === "VILLA";
      if (category === "STUDIO") return p.type === "STUDIO";
      if (category === "BUDGET") return p.rent <= 30000;
      return true;
    });
  }, [properties, category]);

  const handleDemoLaunch = async (role: UserRole) => {
    await loginAsDemoRole(role);
    router.push("/dashboard");
  };

  const activeRoleMeta = ROLE_META[activeRoleTab];

  return (
    <div className="pb-16">
      {/* ── HERO: Search-Led Consumer Marketplace ─────────────────────────── */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-rose-50/70 via-white to-[#FAFAFA] pt-10 pb-14 sm:pt-14 sm:pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Trust-First Rental Ecosystem · Inspired by NoBroker, Airbnb & Razorpay
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Rent verified homes directly.{" "}
              <span className="text-rose-600">Zero brokerage.</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Every listing on Rentify undergoes an on-site{" "}
              <strong className="font-semibold text-slate-900">
                25-point physical inspection
              </strong>{" "}
              before going live — paired with digital leases, instant INR rent
              receipts, and tracked maintenance SLAs.
            </p>
          </div>

          <div className="mt-8">
            <HeroSearchBar />
          </div>

          {/* Quick City Pills & Value Metrics */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-semibold text-slate-500 mr-1">Popular hubs:</span>
            {["Mumbai", "Bengaluru", "Ahmedabad", "Pune", "Delhi NCR"].map((city) => (
              <Link
                key={city}
                href={`/properties?city=${encodeURIComponent(city)}`}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-700 hover:border-rose-300 hover:text-rose-600 transition-colors"
              >
                {city}
              </Link>
            ))}
          </div>

          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Physical Audit Gate</p>
                <p className="text-xs text-slate-500">
                  No unverified ghost listings
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 shrink-0">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Save {formatINR(45000)}+
                </p>
                <p className="text-xs text-slate-500">
                  0% middleman commission fees
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
                <Wrench className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">SLA Repairs</p>
                <p className="text-xs text-slate-500">
                  Direct dispatch to technicians
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CATEGORY FILTER STRIP & MARKETPLACE GRID ──────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setCategory(cat.key)}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              {usingLiveApi
                ? `Live MongoDB Catalog (${filteredProperties.length})`
                : `Curated Preview Catalog (${filteredProperties.length})`}
            </span>
            <Link
              href="/properties"
              className="inline-flex items-center gap-1 font-bold text-rose-600 hover:text-rose-700"
            >
              Full Search <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-3xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property._id || property.id}
                property={property}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── PROBLEM & SOLUTION MINDSET ────────────────────────────────────── */}
      <section
        id="how-trust-works"
        className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
              The Mindset Behind Rentify
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Solving the 3 broken links in traditional renting
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Renting fails when listings, payments, inspections, and repairs live
              in disconnected WhatsApp chats. Rentify connects all 5 stakeholders
              around verified state transitions.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600">
                <ShieldAlert className="h-4 w-4" />
                Problem 01 · Fake Listings
              </div>
              <h3 className="mt-2 text-base font-bold text-slate-900">
                Bait-and-switch photos & brokers
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Traditional portals let anyone post stale photos and charge 1
                month brokerage just to unlock a door.
              </p>
              <div className="mt-4 border-t border-slate-200 pt-3">
                <p className="flex items-start gap-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  Rentify Fix: New owner listings stay in{" "}
                  <code className="font-mono">PENDING_INSPECTION</code> until an
                  assigned Field Inspector verifies the home on-site.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600">
                <CreditCard className="h-4 w-4" />
                Problem 02 · Payment Opacity
              </div>
              <h3 className="mt-2 text-base font-bold text-slate-900">
                Unverified rent & HRA proof chaos
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Cash transfers and messy screenshots create disputes over late
                rent, deposits, and tax documentation.
              </p>
              <div className="mt-4 border-t border-slate-200 pt-3">
                <p className="flex items-start gap-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  Rentify Fix: Razorpay-inspired rent ledger with instant
                  UPI/Card checkout simulation and printable HRA receipts.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600">
                <Wrench className="h-4 w-4" />
                Problem 03 · Repair Black Holes
              </div>
              <h3 className="mt-2 text-base font-bold text-slate-900">
                Unanswered maintenance messages
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Tenants text owners, owners forget to call plumbers, and
                technicians arrive without context.
              </p>
              <div className="mt-4 border-t border-slate-200 pt-3">
                <p className="flex items-start gap-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  Rentify Fix: Live Socket.io tickets dispatch directly from
                  Tenant → Admin/Owner → Service Provider with real-time SLA status.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5-ROLE ECOSYSTEM EXPLORER (1-Click Demo Launch) ─────────────────── */}
      <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-slate-900 p-6 text-white sm:p-10 shadow-xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-rose-300">
                <Users className="h-3.5 w-3.5" />
                One Platform · Five Connected Roles
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Explore every workspace in the Rentify ecosystem
              </h2>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100 transition-colors self-start lg:self-auto"
            >
              Sign In with Real Account <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Role Tabs */}
          <div className="mt-7 flex flex-wrap gap-2">
            {ROLE_ORDER.map((r) => {
              const meta = ROLE_META[r];
              const active = activeRoleTab === r;
              return (
                <button
                  key={r}
                  onClick={() => setActiveRoleTab(r)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-rose-600 text-white shadow-md shadow-rose-600/30"
                      : "bg-white/10 text-slate-300 hover:bg-white/20"
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          {/* Active Role Card */}
          <div className="mt-6 grid grid-cols-1 gap-6 rounded-2xl border border-white/10 bg-white/5 p-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                {activeRoleMeta.label} Workspace
              </p>
              <h3 className="mt-1.5 text-xl font-bold text-white">
                {activeRoleMeta.headline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {activeRoleMeta.problemSolved}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span>
                  Seeded username:{" "}
                  <code className="rounded bg-white/10 px-2 py-0.5 font-mono text-white">
                    {activeRoleMeta.demoUsername}
                  </code>
                </span>
                <span>
                  Password:{" "}
                  <code className="rounded bg-white/10 px-2 py-0.5 font-mono text-white">
                    {activeRoleMeta.demoPassword}
                  </code>
                </span>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-2.5 lg:items-end">
              <button
                onClick={() => handleDemoLaunch(activeRoleTab)}
                className="inline-flex w-full lg:w-auto items-center justify-center gap-2 rounded-full bg-rose-600 px-6 py-3 text-sm font-bold text-white hover:bg-rose-700 transition-colors cursor-pointer"
              >
                Launch {activeRoleMeta.shortLabel} Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="text-[11px] text-slate-400">
                Opens interactive dashboard immediately
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
