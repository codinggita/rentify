"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Bath,
  BedDouble,
  Clock,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Property } from "@/types/rentify";
import { formatINR, getDisplayName } from "@/lib/format";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop&q=80";

export function PropertyCard({ property }: { property: Property }) {
  const [saved, setSaved] = useState(false);
  const id = property._id || property.id || "";
  const image = property.images?.[0] || FALLBACK_IMAGE;
  const isVerified =
    property.status === "AVAILABLE" ||
    property.status === "INSPECTED" ||
    property.isAvailable;
  const isPendingAudit = property.status === "PENDING_INSPECTION";

  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5">
      {/* Photo */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <Link href={`/properties/${id}`} className="relative block h-full w-full">
          <Image
            src={image}
            alt={property.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top-left Verification Badge */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-emerald-700 shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Inspector Verified
            </span>
          ) : isPendingAudit ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50/95 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-amber-800 shadow-sm">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              Audit In Progress
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/85 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              Leased
            </span>
          )}
        </div>

        {/* Save Button */}
        <button
          type="button"
          onClick={() => setSaved((s) => !s)}
          aria-label={saved ? "Remove from saved" : "Save property"}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 backdrop-blur-sm text-slate-700 shadow-sm hover:scale-110 transition-transform cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              saved ? "fill-rose-600 text-rose-600" : "text-slate-700"
            }`}
          />
        </button>

        {/* Bottom-left Zero Brokerage Tag */}
        <div className="absolute bottom-3 left-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-white">
            <Sparkles className="h-3 w-3 text-amber-300" />
            ₹0 Brokerage
          </span>
        </div>
      </div>

      {/* Body */}
      <Link href={`/properties/${id}`} className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
              {property.city} · {property.type}
            </p>
            <h3 className="mt-0.5 truncate text-base font-bold text-slate-900 group-hover:text-rose-600 transition-colors">
              {property.title}
            </h3>
          </div>
          <div className="text-right shrink-0">
            <p className="font-mono text-base font-extrabold text-slate-900">
              {formatINR(property.rent)}
            </p>
            <p className="text-[11px] text-slate-500">/month</p>
          </div>
        </div>

        <p className="mt-1.5 flex items-center gap-1 truncate text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{property.address}</span>
        </p>

        {/* Specs & Amenities */}
        <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
          <span className="flex items-center gap-1">
            <BedDouble className="h-3.5 w-3.5 text-slate-400" />
            {property.bedrooms || 2} BHK
          </span>
          <span className="flex items-center gap-1">
            <Bath className="h-3.5 w-3.5 text-slate-400" />
            {property.bathrooms || 1} Bath
          </span>
          <span className="ml-auto truncate text-[11px] text-slate-400">
            Owner: {getDisplayName(property.owner)}
          </span>
        </div>
      </Link>
    </div>
  );
}
