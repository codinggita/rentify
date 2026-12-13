"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { authApi } from "@/lib/api";
import { ROLE_META } from "@/lib/format";
import { UserRole } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

const ROLES: UserRole[] = ["RENTER", "OWNER", "INSPECTOR", "SERVICE", "ADMIN"];

export default function LoginPage() {
  const router = useRouter();
  const { login, loginWithEmailOtp, loginAsDemoRole, apiOnline } = useAuth();
  const { notify } = useToast();

  const [mode, setMode] = useState<"password" | "otp">("password");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setLoading(true);
    try {
      await login(username.trim(), password, selectedRole || undefined);
      router.push("/dashboard");
    } catch (err) {
      notify(
        "Sign in failed",
        "error",
        err instanceof Error ? err.message : "Invalid username or password."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await authApi.sendEmailOtp(email.trim());
      setOtpSent(true);
      notify(
        "OTP sent!",
        "success",
        res.devOtp
          ? `Dev OTP: ${res.devOtp} (entered automatically in local dev)`
          : `Check ${email} for your 6-digit code.`
      );
      if (res.devOtp) setOtp(res.devOtp);
    } catch (err) {
      notify(
        "Could not send OTP",
        "error",
        err instanceof Error ? err.message : "Ensure this email is registered."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !otp.trim()) return;
    setLoading(true);
    try {
      await loginWithEmailOtp(email.trim(), otp.trim());
      router.push("/dashboard");
    } catch (err) {
      notify(
        "OTP verification failed",
        "error",
        err instanceof Error ? err.message : "Invalid or expired OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const fillSeededCreds = (role: UserRole) => {
    const meta = ROLE_META[role];
    setMode("password");
    setUsername(meta.demoUsername);
    setPassword(meta.demoPassword);
    setSelectedRole(role);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 lg:grid-cols-12">
        {/* Left Brand & Problem-Solving Column */}
        <div className="bg-slate-900 p-8 text-white sm:p-10 lg:col-span-5 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Trust-First Rental Ecosystem
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight">
              One sign-in for your entire rental journey.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in to access your role-specific Rentify command center —
              whether you are renting a verified flat, managing properties,
              conducting field audits, or resolving maintenance SLAs.
            </p>
          </div>

          {/* Seeded Role Switcher */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Quick Test Accounts (Seeded DB / Demo)
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2">
              {ROLES.map((r) => {
                const meta = ROLE_META[r];
                return (
                  <div
                    key={r}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-white">{meta.label}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {meta.demoUsername}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fillSeededCreds(r)}
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 cursor-pointer"
                      >
                        Fill
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await loginAsDemoRole(r);
                          router.push("/dashboard");
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Launch
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="p-8 sm:p-10 lg:col-span-7 flex flex-col justify-center">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-slate-900">Sign In</h2>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                apiOnline
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              {apiOnline ? "Backend Connected" : "Demo Fallback Ready"}
            </span>
          </div>

          {/* Auth Method Tabs */}
          <div className="mt-6 flex gap-2 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode("password")}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                mode === "password"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Username & Password
            </button>
            <button
              type="button"
              onClick={() => setMode("otp")}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                mode === "otp"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Email OTP
            </button>
          </div>

          {mode === "password" ? (
            <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Username
                </label>
                <div className="mt-1.5 relative">
                  <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. amit.kumar or priya.mehta"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Password
                </label>
                <div className="mt-1.5 relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Role Guard (Optional)
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                >
                  <option value="">Auto-detect from account</option>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-600 py-3 text-sm font-bold text-white shadow-md shadow-rose-600/20 hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Signing in..." : "Sign In to Workspace"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Registered Email
                </label>
                <div className="mt-1.5 flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tenant@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    {otpSent ? "Resend" : "Send OTP"}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    6-Digit OTP
                  </label>
                  <div className="mt-1.5 relative">
                    <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 font-mono text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !otpSent}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-600 py-3 text-sm font-bold text-white shadow-md shadow-rose-600/20 hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                Verify & Sign In
                <Sparkles className="h-4 w-4" />
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            New to Rentify?{" "}
            <Link
              href="/signup"
              className="font-bold text-rose-600 hover:text-rose-700"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
