"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CreditCard,
  FileText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_META, getDisplayName } from "@/lib/format";
import { UserRole } from "@/types/rentify";
import { RenterWorkspace } from "@/components/dashboard/RenterWorkspace";
import { OwnerWorkspace } from "@/components/dashboard/OwnerWorkspace";
import { InspectorWorkspace } from "@/components/dashboard/InspectorWorkspace";
import { ServiceWorkspace } from "@/components/dashboard/ServiceWorkspace";
import { AdminWorkspace } from "@/components/dashboard/AdminWorkspace";

const ALL_ROLES: UserRole[] = [
  "RENTER",
  "OWNER",
  "INSPECTOR",
  "SERVICE",
  "ADMIN",
];

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading, isDemoMode, loginAsDemoRole } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-32 animate-pulse rounded-3xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 shadow-sm">
          <ShieldCheck className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Sign in to open your Rentify Workspace
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Each stakeholder gets a dedicated operational workspace. Sign in
            with your account or launch any of the 5 role demos below.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {ALL_ROLES.map((r) => (
              <button
                key={r}
                onClick={() => loginAsDemoRole(r)}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                Demo: {ROLE_META[r].shortLabel}
              </button>
            ))}
          </div>
          <div className="mt-6">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-6 py-3 text-sm font-bold text-white hover:bg-rose-700"
            >
              Go to Sign In <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const roleMeta = ROLE_META[user.role] || ROLE_META.RENTER;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Workspace Banner */}
      <div className="mb-8 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${roleMeta.accentBg} ${roleMeta.accentText}`}
            >
              {roleMeta.label} Workspace
            </span>
            {isDemoMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                <Sparkles className="h-3 w-3" />
                Interactive Demo Mode
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Welcome, {getDisplayName(user)}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">{roleMeta.problemSolved}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/payments"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
            Rent Ledger
          </Link>
          <Link
            href="/lease"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5 text-indigo-600" />
            Lease Agreement
          </Link>
          {isDemoMode && (
            <select
              aria-label="Switch Demo Role"
              value={user.role}
              onChange={(e) => {
                loginAsDemoRole(e.target.value as UserRole);
                router.refresh();
              }}
              className="rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 focus:outline-none cursor-pointer"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  Switch Demo: {ROLE_META[r].shortLabel}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Role Specific Dashboard */}
      {user.role === "RENTER" && <RenterWorkspace />}
      {user.role === "OWNER" && <OwnerWorkspace />}
      {user.role === "INSPECTOR" && <InspectorWorkspace />}
      {user.role === "SERVICE" && <ServiceWorkspace />}
      {user.role === "ADMIN" && <AdminWorkspace />}
    </div>
  );
}
