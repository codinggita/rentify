"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck, Sparkles, User as UserIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_META, getDisplayName } from "@/lib/format";
import { UserRole } from "@/types/rentify";

const ROLES: UserRole[] = ["RENTER", "OWNER", "INSPECTOR", "SERVICE", "ADMIN"];

export default function ProfilePage() {
  const router = useRouter();
  const { user, isDemoMode, apiOnline, loginAsDemoRole, logout } = useAuth();

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-base font-bold text-slate-900">
          Please sign in to view your profile.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-full bg-rose-600 px-6 py-2.5 text-sm font-bold text-white"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Workspace
      </Link>

      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-xl font-extrabold text-white">
              {user.firstName?.[0]?.toUpperCase() || <UserIcon />}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                {getDisplayName(user)}
              </h1>
              <p className="text-xs text-slate-500">
                @{user.username} · {user.email}
              </p>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <ShieldCheck className="h-3 w-3" />
                {ROLE_META[user.role]?.label || user.role}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="rounded-full border border-rose-200 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer self-start"
          >
            Sign Out
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="font-bold uppercase tracking-wider text-slate-400">
              Connection Mode
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {isDemoMode
                ? "Interactive Demo Session"
                : apiOnline
                ? "Live Express + MongoDB Session"
                : "Offline Preview"}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="font-bold uppercase tracking-wider text-slate-400">
              Trust Score
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-emerald-700">
              {user.rating || 4.8} / 5.0 ★
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-rose-600" />
            Test Another Role Workspace (Demo Switcher)
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button
                key={r}
                onClick={() => {
                  loginAsDemoRole(r);
                  router.push("/dashboard");
                }}
                className={`rounded-full border px-4 py-2 text-xs font-bold cursor-pointer ${
                  user.role === r
                    ? "border-rose-600 bg-rose-50 text-rose-700"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {ROLE_META[r].label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
