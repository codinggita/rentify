"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, ShieldCheck, X } from "lucide-react";
import { propertiesApi } from "@/lib/api";
import { DEMO_PROPERTIES } from "@/lib/demo-data";
import { Property } from "@/types/rentify";
import { HeroSearchBar } from "@/components/marketplace/HeroSearchBar";
import { PropertyCard } from "@/components/marketplace/PropertyCard";

function PropertiesExplorer({
  initialCity,
  initialType,
  initialMaxRent,
}: {
  initialCity: string;
  initialType: string;
  initialMaxRent: string;
}) {
  const router = useRouter();
  const [city, setCity] = useState(initialCity);
  const [type, setType] = useState(initialType);
  const [maxRent, setMaxRent] = useState(initialMaxRent);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"recommended" | "rent_asc" | "rent_desc">(
    "recommended"
  );
  const [properties, setProperties] = useState<Property[]>(DEMO_PROPERTIES);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);

  const applySearch = (f: { city: string; type: string; maxRent: string }) => {
    setCity(f.city);
    setType(f.type);
    setMaxRent(f.maxRent);
    const params = new URLSearchParams();
    if (f.city) params.set("city", f.city);
    if (f.type && f.type !== "ALL") params.set("type", f.type);
    if (f.maxRent) params.set("maxRent", f.maxRent);
    router.replace(`/properties${params.toString() ? `?${params.toString()}` : ""}`);
  };

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await propertiesApi.list({
          city: city || undefined,
          type: type !== "ALL" ? type : undefined,
          maxRent: maxRent ? Number(maxRent) : undefined,
        });
        if (active && Array.isArray(res)) {
          setProperties(res);
          setIsLive(true);
        }
      } catch {
        if (active) {
          setProperties(DEMO_PROPERTIES);
          setIsLive(false);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [city, type, maxRent]);

  const displayed = useMemo(() => {
    let list = properties.filter((p) => {
      if (city && !p.city.toLowerCase().includes(city.toLowerCase())) {
        return false;
      }
      if (type && type !== "ALL" && p.type !== type) {
        return false;
      }
      if (maxRent && p.rent > Number(maxRent)) {
        return false;
      }
      if (verifiedOnly && !(p.isAvailable || p.status === "AVAILABLE")) {
        return false;
      }
      return true;
    });

    if (sortBy === "rent_asc") {
      list = [...list].sort((a, b) => a.rent - b.rent);
    } else if (sortBy === "rent_desc") {
      list = [...list].sort((a, b) => b.rent - a.rent);
    }
    return list;
  }, [properties, city, type, maxRent, verifiedOnly, sortBy]);

  const clearFilters = () => {
    setCity("");
    setType("ALL");
    setMaxRent("");
    setVerifiedOnly(false);
    setSortBy("recommended");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Search */}
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Verified Homes Marketplace
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Direct owner listings with zero brokerage and on-site safety inspection badges.
        </p>
        <div className="mt-6">
          <HeroSearchBar
            initialCity={city}
            initialType={type}
            initialMaxRent={maxRent}
            onSearch={applySearch}
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <SlidersHorizontal className="h-3.5 w-3.5 text-rose-600" />
            Filters:
          </span>

          <button
            type="button"
            onClick={() => setVerifiedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              verifiedOnly
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Ready & Verified Only
          </button>

          {(city || type !== "ALL" || maxRent || verifiedOnly) && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <X className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">
            {displayed.length} {displayed.length === 1 ? "home" : "homes"} ·{" "}
            {isLive ? "Live API" : "Preview"}
          </span>
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "recommended" | "rent_asc" | "rent_desc"
              )
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="recommended">Sort: Recommended</option>
            <option value="rent_asc">Rent: Low to High</option>
            <option value="rent_desc">Rent: High to Low</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-3xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center px-4">
          <p className="text-lg font-bold text-slate-900">
            No homes match your current filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try expanding your max budget or clearing the city filter.
          </p>
          <button
            onClick={clearFilters}
            className="mt-4 rounded-full bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700 cursor-pointer"
          >
            Show All Homes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayed.map((p) => (
            <PropertyCard key={p._id || p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function PropertiesExplorerWrapper() {
  const searchParams = useSearchParams();
  const key = searchParams.toString();
  return (
    <PropertiesExplorer
      key={key}
      initialCity={searchParams.get("city") || ""}
      initialType={searchParams.get("type") || "ALL"}
      initialMaxRent={searchParams.get("maxRent") || ""}
    />
  );
}

export default function PropertiesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
          Loading verified homes...
        </div>
      }
    >
      <PropertiesExplorerWrapper />
    </Suspense>
  );
}
