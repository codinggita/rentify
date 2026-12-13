"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { chatApi, propertiesApi, workflowApi } from "@/lib/api";
import { DEMO_PROPERTIES } from "@/lib/demo-data";
import { formatINR, getDisplayName, getStatusMeta } from "@/lib/format";
import { Property } from "@/types/rentify";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&auto=format&fit=crop&q=80",
];

const AUDIT_POINTS = [
  "Ownership & KYC Title Verified",
  "Plumbing & Water Pressure Tested",
  "Electrical Panel & Earthing Checked",
  "Door Locks & Fire Safety Inspected",
];

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isDemoMode } = useAuth();
  const { notify } = useToast();

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [tourNotes, setTourNotes] = useState(
    "Interested in a guided tour this weekend and direct zero-brokerage lease."
  );
  const [submittingTour, setSubmittingTour] = useState(false);
  const [tourSubmitted, setTourSubmitted] = useState(false);
  const [chatText, setChatText] = useState("");
  const [sendingChat, setSendingChat] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const id = params?.id;
      if (!id) return;
      try {
        const res = await propertiesApi.getById(id);
        if (active) setProperty(res);
      } catch {
        const demo =
          DEMO_PROPERTIES.find((p) => p._id === id || p.id === id) ||
          DEMO_PROPERTIES[0];
        if (active) setProperty(demo);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [params?.id]);

  if (loading || !property) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />
      </div>
    );
  }

  const images =
    property.images && property.images.length > 0
      ? property.images
      : FALLBACK_IMAGES;
  const statusMeta = getStatusMeta(
    property.status || (property.isAvailable ? "AVAILABLE" : "BOOKED")
  );
  const securityDeposit = property.rent * 2;
  const brokerageSaved = property.rent;

  const handleBookTour = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify("Sign in required", "info", "Please sign in as a Renter to request a guided tour.");
      router.push("/login");
      return;
    }

    setSubmittingTour(true);
    try {
      if (isDemoMode) {
        setTourSubmitted(true);
        notify(
          "Tour Request Submitted (Demo)",
          "success",
          "Admin & Inspector notified in the demo workflow queue."
        );
      } else {
        await workflowApi.create({
          type: "TOUR_REQUEST",
          propertyId: property._id,
          notes: tourNotes,
        });
        setTourSubmitted(true);
        notify(
          "Guided Tour Requested!",
          "success",
          "Track your request status inside your Renter Workspace."
        );
      }
    } catch (err) {
      notify(
        "Could not submit tour request",
        "error",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setSubmittingTour(false);
    }
  };

  const handleMessageOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (!chatText.trim()) return;

    const ownerId =
      typeof property.owner === "string"
        ? property.owner
        : property.owner?._id || property.owner?.id;

    setSendingChat(true);
    try {
      if (isDemoMode || !ownerId) {
        notify("Message sent to Owner (Demo)", "success", chatText);
        setChatText("");
      } else {
        await chatApi.send(ownerId, chatText.trim());
        notify("Message sent to Owner", "success");
        setChatText("");
      }
    } catch (err) {
      notify(
        "Message failed",
        "error",
        err instanceof Error ? err.message : "Unable to reach owner."
      );
    } finally {
      setSendingChat(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/properties"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Marketplace
      </Link>

      {/* Title & Status */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
              {statusMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Zero Brokerage Direct Lease
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {property.title}
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
            <MapPin className="h-4 w-4 text-rose-600 shrink-0" />
            {property.address}, {property.city}
            {property.pincode ? ` - ${property.pincode}` : ""}
          </p>
        </div>

        <div className="sm:text-right">
          <p className="font-mono text-3xl font-extrabold text-slate-900">
            {formatINR(property.rent)}
          </p>
          <p className="text-xs font-medium text-slate-500">per month · direct to owner</p>
        </div>
      </div>

      {/* Photo Showcase */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="relative md:col-span-8 overflow-hidden rounded-3xl bg-slate-100 aspect-[16/10]">
          <Image
            src={images[0]}
            alt={property.title}
            fill
            className="object-cover"
          />
        </div>
        <div className="md:col-span-4 grid grid-cols-2 md:grid-cols-1 gap-4">
          <div className="relative overflow-hidden rounded-3xl bg-slate-100 aspect-[16/10] md:aspect-auto md:h-full">
            <Image
              src={images[1] || FALLBACK_IMAGES[1]}
              alt={`${property.title} interior`}
              fill
              className="object-cover"
            />
          </div>
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col justify-center">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Rentify Physical Audit
            </div>
            <ul className="mt-3 space-y-1.5">
              {AUDIT_POINTS.map((pt) => (
                <li
                  key={pt}
                  className="flex items-center gap-2 text-xs font-medium text-emerald-900"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Main Content + Sticky Booking Sidebar */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-8">
          {/* Specs */}
          <div className="flex flex-wrap gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2.5 pr-6 border-r border-slate-100">
              <BedDouble className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Bedrooms</p>
                <p className="text-sm font-bold text-slate-900">
                  {property.bedrooms || 2} BHK
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 pr-6 border-r border-slate-100">
              <Bath className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Bathrooms</p>
                <p className="text-sm font-bold text-slate-900">
                  {property.bathrooms || 1} Baths
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs text-slate-500">Verified Owner</p>
                <p className="text-sm font-bold text-slate-900">
                  {getDisplayName(property.owner)}
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h2 className="text-lg font-bold text-slate-900">About this home</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {property.description}
            </p>
          </div>

          {/* Amenities */}
          <div>
            <h2 className="text-lg font-bold text-slate-900">Included Amenities</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(property.amenities?.length
                ? property.amenities
                : ["24x7 Water", "Power Backup", "Verified Lease"]
              ).map((am) => (
                <span
                  key={am}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  {am}
                </span>
              ))}
            </div>
          </div>

          {/* Direct Owner Message */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-rose-600" />
              <h2 className="text-base font-bold text-slate-900">
                Message {getDisplayName(property.owner)} Directly
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              No broker middlemen. Ask about move-in dates, society rules, or parking.
            </p>
            <form onSubmit={handleMessageOwner} className="mt-4 flex gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Hi, is this home available from the 1st of next month?"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingChat}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>
        </div>

        {/* Sticky Move-in & Tour Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-900/5">
            <h3 className="text-base font-bold text-slate-900">
              Transparent Move-In Summary
            </h3>

            <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Monthly Rent</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatINR(property.rent)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Refundable Security Deposit (2 mo)</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatINR(securityDeposit)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Traditional Brokerage Fee</span>
                <span className="font-mono">
                  <s className="text-slate-400 mr-1.5">{formatINR(brokerageSaved)}</s>
                  ₹0
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
              <span>You save with Rentify</span>
              <span className="font-mono text-sm">{formatINR(brokerageSaved)}</span>
            </div>

            {tourSubmitted ? (
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
                <p className="mt-2 text-sm font-bold text-emerald-900">
                  Tour & Lease Request Sent!
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  An Inspector/Admin will confirm your viewing slot shortly.
                </p>
                <Link
                  href="/dashboard"
                  className="mt-3 inline-block rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
                >
                  Track in Workspace
                </Link>
              </div>
            ) : (
              <form onSubmit={handleBookTour} className="mt-5 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Preferred Tour Slot / Note
                </label>
                <textarea
                  rows={3}
                  value={tourNotes}
                  onChange={(e) => setTourNotes(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 focus:border-rose-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingTour}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-600 py-3.5 text-sm font-bold text-white shadow-md shadow-rose-600/25 hover:bg-rose-700 disabled:opacity-50 transition-all cursor-pointer"
                >
                  <CalendarCheck className="h-4 w-4" />
                  {submittingTour
                    ? "Submitting Request..."
                    : "Request Guided Tour / Apply"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
