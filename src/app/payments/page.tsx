"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  IndianRupee,
  Printer,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { LedgerItem, paymentsApi } from "@/lib/api";
import { formatIndianDate, formatINR } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function PaymentsPage() {
  const { user, isDemoMode } = useAuth();
  const { notify } = useToast();

  const [ledger, setLedger] = useState<LedgerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingItem, setPayingItem] = useState<LedgerItem | null>(null);
  const [method, setMethod] = useState<"UPI" | "Card" | "NetBanking">("UPI");
  const [submitting, setSubmitting] = useState(false);
  const [receiptItem, setReceiptItem] = useState<LedgerItem | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await paymentsApi.list();
        if (active && Array.isArray(res)) {
          setLedger(res);
        }
      } catch {
        // Ignore if unauthenticated
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const totalPaid = ledger
    .filter((l) => l.status === "PAID")
    .reduce((acc, item) => acc + item.amount, 0);
  const totalDue = ledger
    .filter((l) => l.status === "DUE")
    .reduce((acc, item) => acc + item.amount, 0);

  const handleConfirmPayment = async () => {
    if (!payingItem) return;
    setSubmitting(true);
    try {
      let updated: LedgerItem;
      if (isDemoMode || !user) {
        updated = {
          ...payingItem,
          status: "PAID",
          method: `${method} · Rentify Escrow`,
          paidAt: new Date().toISOString(),
          txId: `pay_RZP${Math.floor(100000 + Math.random() * 900000)}`,
        };
      } else {
        updated = await paymentsApi.pay(payingItem.id, method);
      }
      setLedger((prev) =>
        prev.map((item) => (item.id === payingItem.id ? updated : item))
      );
      setPayingItem(null);
      setReceiptItem(updated);
      notify(
        "Rent Payment Recorded",
        "success",
        `HRA receipt ${updated.txId} saved.`
      );
    } catch (err) {
      notify(
        "Payment failed",
        "error",
        err instanceof Error ? err.message : "Could not record payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Workspace
      </Link>

      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Razorpay-Inspired Rent Ledger · SQLite Persisted
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Rent Payments & HRA Receipts
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Every rupee paid generates a persistent tax-ready rent receipt for both
          owner and tenant.
        </p>
      </div>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Paid (FY 2026)
          </p>
          <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-600">
            {formatINR(totalPaid)}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Upcoming Due
          </p>
          <p className="mt-2 font-mono text-2xl font-extrabold text-rose-600">
            {formatINR(totalDue)}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Brokerage Saved
          </p>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {formatINR(28000)}
          </p>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Monthly Invoices</h2>
        </div>
        {loading ? (
          <div className="p-6 text-xs text-slate-500">Loading ledger...</div>
        ) : ledger.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No rent invoices found for this account yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ledger.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">
                      {item.id}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        item.status === "PAID"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {item.month} — {item.propertyTitle}
                  </p>
                  {item.paidAt && (
                    <p className="text-xs text-slate-500">
                      Paid on {formatIndianDate(item.paidAt)} via {item.method} ·
                      Ref: <code className="font-mono">{item.txId}</code>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-mono text-base font-extrabold text-slate-900">
                    {formatINR(item.amount)}
                  </span>
                  {item.status === "DUE" ? (
                    <button
                      onClick={() => setPayingItem(item)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <IndianRupee className="h-3.5 w-3.5" />
                      Pay Now
                    </button>
                  ) : (
                    <button
                      onClick={() => setReceiptItem(item)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Receipt
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Checkout Modal */}
      {payingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Rentify Escrow Checkout
                </h3>
                <p className="text-xs text-slate-500">
                  {payingItem.month} · {payingItem.id}
                </p>
              </div>
              <button
                onClick={() => setPayingItem(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-slate-600">
                Payable Amount
              </span>
              <span className="font-mono text-xl font-extrabold text-slate-900">
                {formatINR(payingItem.amount)}
              </span>
            </div>

            <div className="space-y-2 mb-5">
              {(["UPI", "Card", "NetBanking"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-sm font-semibold cursor-pointer ${
                    method === m
                      ? "border-rose-600 bg-rose-50/60 text-rose-700"
                      : "border-slate-200 text-slate-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {m === "UPI" ? (
                      <Smartphone className="h-4 w-4" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    {m === "UPI" ? "UPI / GPay / PhonePe (0% Fee)" : m}
                  </span>
                  {method === m && <CheckCircle2 className="h-4 w-4" />}
                </button>
              ))}
            </div>

            <button
              onClick={handleConfirmPayment}
              disabled={submitting}
              className="w-full rounded-full bg-emerald-600 py-3.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? "Recording..."
                : `Confirm & Pay (${formatINR(payingItem.amount)})`}
            </button>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Official Rent Receipt (HRA)
                </p>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {receiptItem.id}
                </h3>
              </div>
              <button
                onClick={() => setReceiptItem(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Tenant</span>
                <strong className="text-slate-900">
                  {user?.name || user?.firstName || "Amit Kumar"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Property</span>
                <strong className="text-slate-900">
                  {receiptItem.propertyTitle}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Rent Period</span>
                <strong className="text-slate-900">{receiptItem.month}</strong>
              </div>
              <div className="flex justify-between">
                <span>Payment Ref</span>
                <code className="font-mono text-slate-900">
                  {receiptItem.txId}
                </code>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="font-bold text-slate-900">Amount Paid</span>
                <span className="font-mono font-extrabold text-emerald-700">
                  {formatINR(receiptItem.amount)}
                </span>
              </div>
            </div>

            <button
              onClick={() => window.print()}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
