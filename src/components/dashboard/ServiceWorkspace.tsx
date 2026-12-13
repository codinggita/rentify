"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, MapPin, Play, Wrench } from "lucide-react";
import { dashboardApi, maintenanceApi } from "@/lib/api";
import { DEMO_SERVICE_DASHBOARD } from "@/lib/demo-data";
import { formatIndianDate, getStatusMeta } from "@/lib/format";
import { MaintenanceTicket, ServiceDashboardData } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export function ServiceWorkspace() {
  const { user, isDemoMode } = useAuth();
  const { notify } = useToast();

  const [data, setData] = useState<ServiceDashboardData>(DEMO_SERVICE_DASHBOARD);
  const [loading, setLoading] = useState(!isDemoMode);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (isDemoMode) return;
    try {
      const res = await dashboardApi.getService();
      setData(res);
    } catch {
      setData(DEMO_SERVICE_DASHBOARD);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    async function init() {
      try {
        const res = await dashboardApi.getService();
        if (active) setData(res);
      } catch {
        if (active) setData(DEMO_SERVICE_DASHBOARD);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const handleAcceptJob = async (ticket: MaintenanceTicket) => {
    setBusyId(ticket._id);
    try {
      if (isDemoMode) {
        setData((prev) => ({
          ...prev,
          availableRequests: prev.availableRequests.filter(
            (t) => t._id !== ticket._id
          ),
          activeSchedule: [
            { ...ticket, status: "IN_PROGRESS", assignedTo: user },
            ...prev.activeSchedule,
          ],
        }));
        notify("Work Order Accepted (Demo)", "success");
      } else {
        await maintenanceApi.updateStatus(ticket._id, {
          status: "IN_PROGRESS",
          assignedTo: user?.id,
        });
        notify("Work Order Accepted!", "success", "Tenant & Owner notified.");
        await loadData();
      }
    } catch (err) {
      notify(
        "Could not accept job",
        "error",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveJob = async (ticket: MaintenanceTicket) => {
    setBusyId(ticket._id);
    try {
      if (isDemoMode) {
        setData((prev) => ({
          ...prev,
          activeSchedule: prev.activeSchedule.filter(
            (t) => t._id !== ticket._id
          ),
          history: [{ ...ticket, status: "RESOLVED" }, ...prev.history],
        }));
        notify("Ticket Marked Resolved (Demo)", "success");
      } else {
        await maintenanceApi.updateStatus(ticket._id, { status: "RESOLVED" });
        notify("Ticket Resolved!", "success", "SLA completed.");
        await loadData();
      }
    } catch (err) {
      notify(
        "Update failed",
        "error",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
    );
  }

  return (
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Open Dispatch Pool
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-amber-600">
            {data.availableRequests.length}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            My Active Jobs
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-indigo-600">
            {data.activeSchedule.length}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Resolved SLAs
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-600">
            {data.history.length}
          </p>
        </div>
      </div>

      {/* Active Schedule */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-4">
          <Wrench className="h-5 w-5 text-indigo-600" />
          My Active Work Orders
        </h2>
        {data.activeSchedule.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No active jobs assigned right now. Claim one from the open pool below.
          </p>
        ) : (
          <div className="space-y-3">
            {data.activeSchedule.map((t) => {
              const st = getStatusMeta(t.status);
              const pr = getStatusMeta(t.priority);
              return (
                <div
                  key={t._id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${pr.badgeClass}`}
                      >
                        {t.priority}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900">
                      {t.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">{t.description}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {t.property?.title || "Property"} · {t.property?.address || ""}
                    </p>
                  </div>
                  <button
                    onClick={() => handleResolveJob(t)}
                    disabled={busyId === t._id}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Resolved
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Open Pool */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
          <Clock className="h-4 w-4 text-amber-600" />
          Available Open Requests
        </h3>
        {data.availableRequests.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No open unassigned tickets right now.
          </p>
        ) : (
          <div className="space-y-3">
            {data.availableRequests.map((t) => (
              <div
                key={t._id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      {t.priority} PRIORITY
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatIndianDate(t.createdAt)}
                    </span>
                  </div>
                  <h4 className="mt-1 text-sm font-bold text-slate-900">
                    {t.title}
                  </h4>
                  <p className="text-xs text-slate-600">{t.description}</p>
                </div>
                <button
                  onClick={() => handleAcceptJob(t)}
                  disabled={busyId === t._id}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  Claim Job
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* History */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          Completed Work History
        </h3>
        {data.history.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No completed tickets yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {data.history.map((h) => (
              <div
                key={h._id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{h.title}</p>
                  <p className="text-xs text-slate-500">
                    {h.property?.title || "Residence"}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  RESOLVED
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
