"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CreditCard,
  FileText,
  Home,
  Plus,
  Wrench,
  X,
} from "lucide-react";
import { dashboardApi, maintenanceApi } from "@/lib/api";
import { DEMO_RENTER_DASHBOARD } from "@/lib/demo-data";
import { formatIndianDate, formatINR, getStatusMeta } from "@/lib/format";
import { RenterDashboardData, TicketPriority } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { PropertyCard } from "@/components/marketplace/PropertyCard";

export function RenterWorkspace() {
  const { isDemoMode } = useAuth();
  const { notify } = useToast();

  const [data, setData] = useState<RenterDashboardData>(DEMO_RENTER_DASHBOARD);
  const [loading, setLoading] = useState(!isDemoMode);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("MEDIUM");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (isDemoMode) return;
    try {
      const res = await dashboardApi.getRenter();
      setData(res);
    } catch {
      setData(DEMO_RENTER_DASHBOARD);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    async function init() {
      try {
        const res = await dashboardApi.getRenter();
        if (active) setData(res);
      } catch {
        if (active) setData(DEMO_RENTER_DASHBOARD);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const handleRaiseTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      if (isDemoMode) {
        setData((prev) => ({
          ...prev,
          maintenanceTickets: [
            {
              _id: `demo-ticket-${Date.now()}`,
              property: prev.lease?.property || null,
              title: title.trim(),
              description: description.trim(),
              priority,
              status: "OPEN",
              category: "Maintenance",
              createdAt: new Date().toISOString(),
            },
            ...prev.maintenanceTickets,
          ],
        }));
        notify("Maintenance Ticket Logged (Demo)", "success");
      } else {
        const propertyId = data.lease?.property?._id || data.properties?.[0]?._id;
        if (!propertyId) {
          throw new Error("No active leased property found to attach ticket.");
        }
        await maintenanceApi.create({
          property: propertyId,
          title: title.trim(),
          description: description.trim(),
          priority,
          category: "Maintenance",
        });
        notify(
          "Maintenance Ticket Created",
          "success",
          "Admin and Service Providers have been notified in real time."
        );
        await loadData();
      }
      setTitle("");
      setDescription("");
      setModalOpen(false);
    } catch (err) {
      notify(
        "Failed to raise ticket",
        "error",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-3xl bg-white border border-slate-200" />
        <div className="h-64 animate-pulse rounded-3xl bg-white border border-slate-200" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Active Lease Hero */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Home className="h-3.5 w-3.5" />
              Active Residence
            </span>
            {data.lease && (
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                  getStatusMeta(data.lease.status).badgeClass
                }`}
              >
                {getStatusMeta(data.lease.status).label}
              </span>
            )}
          </div>

          {data.lease ? (
            <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {data.lease.property?.title || "Leased Property"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {data.lease.property?.address}, {data.lease.property?.city}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Lease Term: {formatIndianDate(data.lease.startDate)} →{" "}
                  {formatIndianDate(data.lease.endDate)}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Monthly Rent
                </p>
                <p className="font-mono text-2xl font-extrabold text-slate-900">
                  {formatINR(data.lease.rentAmount)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 sm:justify-end">
                  <Link
                    href="/payments"
                    className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Pay Rent
                  </Link>
                  <Link
                    href="/lease"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Lease PDF
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-start gap-3">
              <p className="text-sm text-slate-600">
                You don&apos;t have an active lease yet. Browse verified homes and request a guided tour.
              </p>
              <Link
                href="/properties"
                className="rounded-full bg-rose-600 px-5 py-2 text-xs font-bold text-white"
              >
                Explore Verified Homes
              </Link>
            </div>
          )}
        </div>

        {/* Quick Maintenance Action */}
        <div className="lg:col-span-4 rounded-3xl bg-slate-900 p-6 text-white flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
              <Wrench className="h-3.5 w-3.5" />
              24h Maintenance SLA
            </span>
            <h3 className="mt-3 text-lg font-bold">Need a repair at home?</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Skip unreturned WhatsApp messages. Log a structured ticket and track
              verified technician dispatch live.
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-rose-600 py-3 text-sm font-bold text-white hover:bg-rose-700 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Raise Maintenance Ticket
          </button>
        </div>
      </div>

      {/* Tickets & Tour Requests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Maintenance Tickets */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">
              My Maintenance Tickets
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              {data.maintenanceTickets.length} total
            </span>
          </div>

          {data.maintenanceTickets.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No maintenance tickets raised yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.maintenanceTickets.map((t) => {
                const st = getStatusMeta(t.status);
                const pr = getStatusMeta(t.priority);
                return (
                  <div
                    key={t._id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{t.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {t.description}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-semibold ${pr.badgeClass}`}
                      >
                        {t.priority}
                      </span>
                      {t.assignedTo && (
                        <span>
                          Technician:{" "}
                          <strong className="text-slate-700">
                            {t.assignedTo.firstName} {t.assignedTo.lastName || ""}
                          </strong>
                        </span>
                      )}
                      <span className="ml-auto">
                        {formatIndianDate(t.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tour & Workflow Requests */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-rose-600" />
              My Tour & Lease Applications
            </h3>
            <Link
              href="/properties"
              className="text-xs font-bold text-rose-600 hover:underline"
            >
              Book Tour →
            </Link>
          </div>

          {!data.workflowRequests || data.workflowRequests.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No tour requests yet. Explore verified homes to schedule a viewing.
            </p>
          ) : (
            <div className="space-y-3">
              {data.workflowRequests.map((wf) => {
                const st = getStatusMeta(wf.status);
                return (
                  <div
                    key={wf._id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {wf.property?.title || "Property Tour"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {wf.notes || "Guided tour requested"}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Suggested Verified Homes */}
      {data.properties && data.properties.length > 0 && (
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 mb-4">
            Recommended Verified Homes
          </h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {data.properties.map((p) => (
              <PropertyCard key={p._id} property={p} />
            ))}
          </div>
        </div>
      )}

      {/* Raise Maintenance Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                New Maintenance Ticket
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRaiseTicket} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Issue Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Bathroom tap leakage"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                >
                  <option value="LOW">LOW — Routine fix</option>
                  <option value="MEDIUM">MEDIUM — Standard SLA</option>
                  <option value="HIGH">HIGH — Urgent leak / outage</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Details for Technician
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe exact location & availability window..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-rose-600 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Submitting..." : "Submit Work Order"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
