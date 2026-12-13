"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, MapPin, ShieldCheck, X } from "lucide-react";
import { dashboardApi, workflowApi } from "@/lib/api";
import { DEMO_INSPECTOR_DASHBOARD } from "@/lib/demo-data";
import { formatIndianDate, getStatusMeta } from "@/lib/format";
import { InspectorDashboardData, WorkflowRequest } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

const CHECKLIST_ITEMS = [
  "Ownership & KYC Documents Verified",
  "Water Supply & Plumbing Leak Check Passed",
  "Electrical Panel, MCB & Earthing Safe",
  "Main Locks, Windows & Fire Safety Compliant",
];

export function InspectorWorkspace() {
  const { isDemoMode } = useAuth();
  const { notify } = useToast();

  const [data, setData] = useState<InspectorDashboardData>(
    DEMO_INSPECTOR_DASHBOARD
  );
  const [loading, setLoading] = useState(!isDemoMode);
  const [activeJob, setActiveJob] = useState<WorkflowRequest | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({
    [CHECKLIST_ITEMS[0]]: true,
    [CHECKLIST_ITEMS[1]]: true,
    [CHECKLIST_ITEMS[2]]: true,
    [CHECKLIST_ITEMS[3]]: true,
  });
  const [notes, setNotes] = useState(
    "Physical inspection passed all 4 safety & title checks. Ready for marketplace."
  );
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (isDemoMode) return;
    try {
      const res = await dashboardApi.getInspector();
      setData(res);
    } catch {
      setData(DEMO_INSPECTOR_DASHBOARD);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    async function init() {
      try {
        const res = await dashboardApi.getInspector();
        if (active) setData(res);
      } catch {
        if (active) setData(DEMO_INSPECTOR_DASHBOARD);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const handleCompleteAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJob) return;
    setSubmitting(true);
    try {
      if (isDemoMode) {
        setData((prev) => ({
          ...prev,
          schedule: prev.schedule.filter((j) => j._id !== activeJob._id),
          history: [
            { ...activeJob, status: "COMPLETED", notes },
            ...prev.history,
          ],
        }));
        notify(
          "Inspection Completed (Demo)",
          "success",
          "Property verified and published as AVAILABLE on marketplace."
        );
      } else {
        await workflowApi.updateStatus(activeJob._id, {
          status: "COMPLETED",
          notes,
        });
        notify(
          "Property Certified & Published!",
          "success",
          "Owner has been notified and listing is now AVAILABLE."
        );
        await loadData();
      }
      setActiveJob(null);
    } catch (err) {
      notify(
        "Audit submission failed",
        "error",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
    );
  }

  return (
    <div className="space-y-8">
      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Assigned Field Audits
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-indigo-600">
            {data.schedule.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Properties awaiting your on-site certification
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Completed Certifications
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-600">
            {data.history.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Homes verified & unlocked for zero-brokerage renting
          </p>
        </div>
      </div>

      {/* Assigned Audits */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-4">
          <ClipboardCheck className="h-5 w-5 text-indigo-600" />
          Assigned Inspection Schedule
        </h2>
        {data.schedule.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            All assigned inspections are complete! Check back when Admin assigns new listings.
          </p>
        ) : (
          <div className="space-y-3">
            {data.schedule.map((job) => {
              const st = getStatusMeta(job.status);
              return (
                <div
                  key={job._id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatIndianDate(job.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900">
                      {job.property?.title || "Property Inspection"}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {job.property?.address}, {job.property?.city}
                    </p>
                    {job.notes && (
                      <p className="mt-1 text-xs text-slate-500">{job.notes}</p>
                    )}
                  </div>
                  <button
                    onClick={() => setActiveJob(job)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer shrink-0"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Conduct & Approve Audit
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Audit History */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          Completed Audit Log
        </h3>
        {data.history.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No completed audits recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {data.history.map((item) => (
              <div
                key={item._id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {item.property?.title || "Inspected Home"}
                  </p>
                  <p className="text-xs text-slate-500">{item.notes}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  CERTIFIED
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Audit Checklist Modal */}
      {activeJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Field Certification Checklist
                </h3>
                <p className="text-xs text-slate-500">
                  {activeJob.property?.title}
                </p>
              </div>
              <button
                onClick={() => setActiveJob(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCompleteAudit} className="space-y-4">
              <div className="space-y-2">
                {CHECKLIST_ITEMS.map((item) => (
                  <label
                    key={item}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checks[item])}
                      onChange={(e) =>
                        setChecks((prev) => ({
                          ...prev,
                          [item]: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-emerald-600"
                    />
                    {item}
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Inspector Verdict Notes
                </label>
                <textarea
                  rows={3}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={
                  submitting || !Object.values(checks).every(Boolean)
                }
                className="w-full rounded-full bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? "Publishing..."
                  : "Approve & Publish Listing Live"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
