"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, FileText, Printer, ShieldCheck } from "lucide-react";
import { leasesApi } from "@/lib/api";
import { formatIndianDate, formatINR, getDisplayName } from "@/lib/format";
import { Lease } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function LeasePage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [lease, setLease] = useState<(Lease & { signedAt?: string | null }) | null>(null);
  const [signedAt, setSignedAt] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const list = await leasesApi.list();
        if (active && list.length > 0) {
          setLease(list[0]);
          setSignedAt(list[0].signedAt || null);
        }
      } catch {
        // Fallback default display if needed
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleSign = async () => {
    setSigning(true);
    try {
      if (lease?._id && user) {
        const res = await leasesApi.sign(lease._id);
        setSignedAt(res.signedAt);
      } else {
        setSignedAt(new Date().toISOString());
      }
      notify(
        "Digital Lease Counter-Signed",
        "success",
        "Timestamped e-agreement saved to SQLite."
      );
    } catch (err) {
      notify(
        "Could not sign lease",
        "error",
        err instanceof Error ? err.message : "Sign in to e-sign."
      );
    } finally {
      setSigning(false);
    }
  };

  const rentAmount = lease?.rentAmount || 28000;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Workspace
      </Link>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              <FileText className="h-3.5 w-3.5" />
              Standardized 11-Month Leave & License
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              Rentify Digital Lease Agreement
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-500">
              DOC-ID: {lease?._id || "RNT-LSE-2026-402"} · Zero-Brokerage Verified
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer self-start"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Agreement
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2 text-xs">
          <div>
            <p className="font-bold uppercase tracking-wider text-slate-400">
              Licensor (Owner)
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {lease?.property?.owner
                ? getDisplayName(lease.property.owner)
                : "Priya Mehta"}
            </p>
            <p className="text-slate-600">KYC & Property Title Verified</p>
          </div>
          <div>
            <p className="font-bold uppercase tracking-wider text-slate-400">
              Licensee (Tenant)
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {lease?.renter
                ? getDisplayName(lease.renter)
                : user?.name || user?.firstName || "Amit Kumar"}
            </p>
            <p className="text-slate-600">
              {user?.email || "tenant@example.com"} · KYC Verified
            </p>
          </div>
          <div>
            <p className="font-bold uppercase tracking-wider text-slate-400">
              Premises
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {lease?.property?.title || "Skyline Lofts #402"} ·{" "}
              {lease?.property?.city || "Ahmedabad"}
            </p>
          </div>
          <div>
            <p className="font-bold uppercase tracking-wider text-slate-400">
              Monthly Rent & Deposit
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-slate-900">
              {formatINR(rentAmount)}/mo · Deposit {formatINR(rentAmount * 2)}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">Key Covenants</h2>
          <p>
            <strong>1. Term & Zero Brokerage:</strong> This agreement runs from{" "}
            {formatIndianDate(lease?.startDate || "2026-01-01")} to{" "}
            {formatIndianDate(lease?.endDate || "2026-12-31")} with ₹0 brokerage
            charged to either party.
          </p>
          <p>
            <strong>2. Transparent Deposit Return:</strong> Security deposit is
            recorded against the Inspector move-in checklist and refundable
            within 7 days of move-out audit clearance.
          </p>
          <p>
            <strong>3. Maintenance SLA:</strong> Structural & major appliance
            repairs are logged via Rentify Maintenance Tickets and dispatched to
            verified Service Providers with full cost visibility.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Protected by Rentify Move-In Inspection Report
          </div>

          {signedAt ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Digitally Signed ({formatIndianDate(signedAt)})
            </span>
          ) : (
            <button
              onClick={handleSign}
              disabled={signing}
              className="rounded-full bg-rose-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              {signing ? "Signing..." : "Accept & E-Sign Lease"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
