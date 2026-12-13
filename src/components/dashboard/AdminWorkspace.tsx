"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  IndianRupee,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import { dashboardApi, maintenanceApi, usersApi, workflowApi } from "@/lib/api";
import { DEMO_ADMIN_DASHBOARD, DEMO_USERS } from "@/lib/demo-data";
import {
  formatIndianDate,
  formatINR,
  getDisplayName,
  getStatusMeta,
} from "@/lib/format";
import { AdminDashboardData, User } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export function AdminWorkspace() {
  const { isDemoMode } = useAuth();
  const { notify } = useToast();

  const [data, setData] = useState<AdminDashboardData>(DEMO_ADMIN_DASHBOARD);
  const [inspectors, setInspectors] = useState<User[]>([DEMO_USERS.INSPECTOR]);
  const [providers, setProviders] = useState<User[]>([DEMO_USERS.SERVICE]);
  const [selectedInspectors, setSelectedInspectors] = useState<
    Record<string, string>
  >({});
  const [selectedProviders, setSelectedProviders] = useState<
    Record<string, string>
  >({});
  const [loading, setLoading] = useState(!isDemoMode);

  const loadData = useCallback(async () => {
    if (isDemoMode) return;
    try {
      const [stats, ins, prov] = await Promise.all([
        dashboardApi.getAdmin(),
        usersApi.getInspectors().catch(() => []),
        usersApi.getServiceProviders().catch(() => []),
      ]);
      setData(stats);
      if (ins.length) setInspectors(ins);
      if (prov.length) setProviders(prov);
    } catch {
      setData(DEMO_ADMIN_DASHBOARD);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    async function init() {
      try {
        const [stats, ins, prov] = await Promise.all([
          dashboardApi.getAdmin(),
          usersApi.getInspectors().catch(() => []),
          usersApi.getServiceProviders().catch(() => []),
        ]);
        if (active) {
          setData(stats);
          if (ins.length) setInspectors(ins);
          if (prov.length) setProviders(prov);
        }
      } catch {
        if (active) setData(DEMO_ADMIN_DASHBOARD);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const handleAssignInspector = async (wfId: string) => {
    const inspectorId =
      selectedInspectors[wfId] || inspectors[0]?._id || inspectors[0]?.id;
    if (!inspectorId) {
      notify("No inspector available", "error");
      return;
    }
    try {
      if (isDemoMode) {
        const chosen = inspectors.find(
          (i) => (i._id || i.id) === inspectorId
        );
        setData((prev) => ({
          ...prev,
          workflowRequests: prev.workflowRequests.map((r) =>
            r._id === wfId
              ? { ...r, status: "ASSIGNED", assignedInspector: chosen || null }
              : r
          ),
        }));
        notify("Inspector Assigned (Demo)", "success");
      } else {
        await workflowApi.updateStatus(wfId, {
          status: "ASSIGNED",
          assignedInspector: inspectorId,
        });
        notify("Inspector Dispatched!", "success", "Socket alert sent.");
        await loadData();
      }
    } catch (err) {
      notify(
        "Assignment failed",
        "error",
        err instanceof Error ? err.message : "Could not assign inspector."
      );
    }
  };

  const handleAssignProvider = async (ticketId: string) => {
    const providerId =
      selectedProviders[ticketId] || providers[0]?._id || providers[0]?.id;
    if (!providerId) return;
    try {
      if (isDemoMode) {
        const chosen = providers.find((p) => (p._id || p.id) === providerId);
        setData((prev) => ({
          ...prev,
          recentTickets: prev.recentTickets.map((t) =>
            t._id === ticketId
              ? { ...t, status: "IN_PROGRESS", assignedTo: chosen || null }
              : t
          ),
        }));
        notify("Technician Dispatched (Demo)", "success");
      } else {
        await maintenanceApi.updateStatus(ticketId, {
          assignedTo: providerId,
          status: "IN_PROGRESS",
        });
        notify("Technician Assigned!", "success");
        await loadData();
      }
    } catch (err) {
      notify(
        "Dispatch failed",
        "error",
        err instanceof Error ? err.message : "Could not assign technician."
      );
    }
  };

  if (loading) {
    return (
      <div className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-white" />
    );
  }

  return (
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Users
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {data.stats.users}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Properties
            <Building2 className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {data.stats.properties}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            Active Lease Volume
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {formatINR(data.stats.revenue)}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            Operational Alerts
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {data.stats.alerts}
          </p>
        </div>
      </div>

      {/* Verification & Tour Queue */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-4">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          Inspection & Tour Orchestration Queue
        </h2>
        {data.workflowRequests.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No pending workflow requests.
          </p>
        ) : (
          <div className="space-y-3">
            {data.workflowRequests.map((wf) => {
              const st = getStatusMeta(wf.status);
              const defaultInsId =
                selectedInspectors[wf._id] ||
                inspectors[0]?._id ||
                inspectors[0]?.id ||
                "";
              return (
                <div
                  key={wf._id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {wf.type.replaceAll("_", " ")}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatIndianDate(wf.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                      {wf.property?.title || "Property Request"} ·{" "}
                      <span className="font-normal text-slate-500">
                        by {getDisplayName(wf.requester)}
                      </span>
                    </h3>
                    {wf.notes && (
                      <p className="mt-0.5 text-xs text-slate-600">{wf.notes}</p>
                    )}
                  </div>

                  {wf.status !== "COMPLETED" && wf.status !== "ASSIGNED" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={defaultInsId}
                        onChange={(e) =>
                          setSelectedInspectors((prev) => ({
                            ...prev,
                            [wf._id]: e.target.value,
                          }))
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        {inspectors.map((ins) => (
                          <option
                            key={ins._id || ins.id}
                            value={ins._id || ins.id}
                          >
                            {getDisplayName(ins)}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleAssignInspector(wf._id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Assign Inspector
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-slate-600">
                      Inspector:{" "}
                      {wf.assignedInspector
                        ? getDisplayName(wf.assignedInspector)
                        : "Assigned"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Maintenance Dispatch + Users */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Wrench className="h-4 w-4 text-rose-600" />
            Maintenance Ticket Dispatch
          </h3>
          <div className="space-y-3">
            {data.recentTickets.map((t) => {
              const st = getStatusMeta(t.status);
              const defaultProvId =
                selectedProviders[t._id] ||
                providers[0]?._id ||
                providers[0]?.id ||
                "";
              return (
                <div
                  key={t._id}
                  className="rounded-2xl border border-slate-200 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{t.title}</p>
                      <p className="text-xs text-slate-500">
                        {t.property?.title || "Property"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${st.badgeClass}`}
                    >
                      {st.label}
                    </span>
                  </div>
                  {t.status === "OPEN" && (
                    <div className="flex items-center gap-2 pt-1">
                      <select
                        value={defaultProvId}
                        onChange={(e) =>
                          setSelectedProviders((prev) => ({
                            ...prev,
                            [t._id]: e.target.value,
                          }))
                        }
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold"
                      >
                        {providers.map((p) => (
                          <option key={p._id || p.id} value={p._id || p.id}>
                            {getDisplayName(p)}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleAssignProvider(t._id)}
                        className="rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                      >
                        Dispatch
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            Ecosystem Directory
          </h3>
          <div className="space-y-2.5">
            {data.users.map((u) => (
              <div
                key={u._id || u.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {getDisplayName(u)}
                  </p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </div>
                <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
