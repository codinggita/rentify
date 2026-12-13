"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  IndianRupee,
  MessageSquare,
  Plus,
  ShieldCheck,
  TrendingUp,
  Wrench,
  X,
} from "lucide-react";
import { dashboardApi, propertiesApi } from "@/lib/api";
import { DEMO_OWNER_DASHBOARD } from "@/lib/demo-data";
import {
  formatIndianDate,
  formatINR,
  getDisplayName,
  getStatusMeta,
} from "@/lib/format";
import { OwnerDashboardData, PropertyType } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export function OwnerWorkspace() {
  const { isDemoMode } = useAuth();
  const { notify } = useToast();

  const [data, setData] = useState<OwnerDashboardData>(DEMO_OWNER_DASHBOARD);
  const [loading, setLoading] = useState(!isDemoMode);
  const [addOpen, setAddOpen] = useState(false);

  // New Property Form
  const [title, setTitle] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [address, setAddress] = useState("");
  const [rent, setRent] = useState("32000");
  const [bedrooms, setBedrooms] = useState("2");
  const [bathrooms, setBathrooms] = useState("2");
  const [type, setType] = useState<PropertyType>("APARTMENT");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (isDemoMode) return;
    try {
      const res = await dashboardApi.getOwner();
      setData(res);
    } catch {
      setData(DEMO_OWNER_DASHBOARD);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    async function init() {
      try {
        const res = await dashboardApi.getOwner();
        if (active) setData(res);
      } catch {
        if (active) setData(DEMO_OWNER_DASHBOARD);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        city: city.trim(),
        address: address.trim(),
        rent: Number(rent),
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        type,
        description: description.trim(),
        amenities: ["WiFi", "Parking", "24x7 Security"],
        images: [
          "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop&q=80",
        ],
      };

      if (isDemoMode) {
        setData((prev) => ({
          ...prev,
          properties: [
            {
              _id: `demo-prop-${Date.now()}`,
              ...payload,
              isAvailable: false,
              status: "PENDING_INSPECTION",
            },
            ...prev.properties,
          ],
          analytics: {
            ...prev.analytics,
            activeProperties: (prev.analytics.activeProperties || 0) + 1,
          },
        }));
        notify(
          "Listing Submitted for Audit (Demo)",
          "success",
          "Property placed in PENDING_INSPECTION until Inspector approval."
        );
      } else {
        await propertiesApi.create(payload);
        notify(
          "Property Submitted for Inspection",
          "success",
          "Admin has been notified to assign a Field Inspector."
        );
        await loadData();
      }
      setTitle("");
      setAddress("");
      setDescription("");
      setAddOpen(false);
    } catch (err) {
      notify(
        "Failed to list property",
        "error",
        err instanceof Error ? err.message : "Please verify fields and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-3xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            Monthly Rent Run-Rate
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {formatINR(data.analytics?.totalRevenue)}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            Occupancy Rate
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {data.analytics?.occupancyRate ?? 0}%
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            Listed Properties
            <Building2 className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {data.analytics?.activeProperties ?? data.properties.length}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            Open Repairs
            <Wrench className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {data.analytics?.pendingMaintenance ?? 0}
          </p>
        </div>
      </div>

      {/* Portfolio + Action Header */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              My Rental Portfolio
            </h2>
            <p className="text-xs text-slate-500">
              New listings go through a physical audit before becoming visible to
              renters.
            </p>
          </div>
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            List New Property
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.properties.map((p) => {
            const st = getStatusMeta(
              p.status || (p.isAvailable ? "AVAILABLE" : "BOOKED")
            );
            return (
              <div
                key={p._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4 hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                      {p.city} · {p.type}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${st.badgeClass}`}
                    >
                      {st.label}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                    {p.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                    {p.address}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="font-mono text-sm font-extrabold text-slate-900">
                    {formatINR(p.rent)}/mo
                  </span>
                  <Link
                    href={`/properties/${p._id}`}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    View Listing →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Maintenance & Tenant Messages */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Verification & Lease Pipeline
          </h3>
          {!data.workflowRequests || data.workflowRequests.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No pending verification requests.
            </p>
          ) : (
            <div className="space-y-3">
              {data.workflowRequests.map((wf) => {
                const st = getStatusMeta(wf.status);
                return (
                  <div
                    key={wf._id}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {wf.property?.title || "Listing Approval"}
                      </p>
                      <p className="text-xs text-slate-500">{wf.notes}</p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeClass}`}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-rose-600" />
            Recent Tenant Messages
          </h3>
          {!data.messages || data.messages.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No recent tenant messages.
            </p>
          ) : (
            <div className="space-y-3">
              {data.messages.slice(0, 5).map((m) => (
                <div
                  key={m._id}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <strong className="text-slate-900">
                      {getDisplayName(m.sender)}
                    </strong>
                    <span className="text-slate-400">
                      {formatIndianDate(m.createdAt || m.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{m.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Property Maintenance Tickets */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="h-4 w-4 text-amber-600" />
            Property Maintenance Tickets
          </h3>
          <span className="text-xs font-semibold text-slate-500">
            {data.maintenanceTickets.length} tickets
          </span>
        </div>
        {data.maintenanceTickets.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No active repair requests across your properties.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.maintenanceTickets.map((t) => {
              const st = getStatusMeta(t.status);
              return (
                <div
                  key={t._id}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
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
                  <p className="mt-1.5 text-xs text-slate-600">{t.description}</p>
                  {t.assignedTo && (
                    <p className="mt-2 text-[11px] font-semibold text-emerald-700">
                      Assigned: {getDisplayName(t.assignedTo)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Property Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  List a Property on Rentify
                </h3>
                <p className="text-xs text-slate-500">
                  Zero brokerage · Triggers physical inspection workflow
                </p>
              </div>
              <button
                onClick={() => setAddOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProperty} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Listing Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Sunlit 2BHK in Indiranagar"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as PropertyType)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                  >
                    <option value="APARTMENT">APARTMENT</option>
                    <option value="VILLA">VILLA</option>
                    <option value="STUDIO">STUDIO</option>
                    <option value="HOUSE">HOUSE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="100 Feet Road, Indiranagar"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Rent (₹/mo)
                  </label>
                  <input
                    type="number"
                    required
                    value={rent}
                    onChange={(e) => setRent(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-mono focus:border-rose-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    BHK
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Baths
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Property Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Highlights, furnishing, proximity to metro/IT hubs..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                Submitting creates a verification request so an Inspector can certify your property.
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-rose-600 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Submitting..." : "Submit for Inspection"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
