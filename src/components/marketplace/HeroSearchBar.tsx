"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Home, IndianRupee, MapPin, Search } from "lucide-react";

const CITIES = ["All Cities", "Mumbai", "Bengaluru", "Ahmedabad", "Pune", "Delhi NCR"];
const TYPES = [
  { value: "ALL", label: "Any Home" },
  { value: "APARTMENT", label: "Apartment" },
  { value: "VILLA", label: "Villa" },
  { value: "STUDIO", label: "Studio" },
  { value: "HOUSE", label: "House" },
];
const BUDGETS = [
  { value: "", label: "Any Budget" },
  { value: "20000", label: "Up to ₹20,000" },
  { value: "35000", label: "Up to ₹35,000" },
  { value: "60000", label: "Up to ₹60,000" },
  { value: "100000", label: "Up to ₹1,00,000" },
];

export function HeroSearchBar({
  initialCity = "",
  initialType = "ALL",
  initialMaxRent = "",
  onSearch,
}: {
  initialCity?: string;
  initialType?: string;
  initialMaxRent?: string;
  onSearch?: (filters: { city: string; type: string; maxRent: string }) => void;
}) {
  const router = useRouter();
  const [city, setCity] = useState(initialCity || "All Cities");
  const [type, setType] = useState(initialType || "ALL");
  const [maxRent, setMaxRent] = useState(initialMaxRent || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCity = city === "All Cities" ? "" : city;
    if (onSearch) {
      onSearch({ city: cleanCity, type, maxRent });
      return;
    }
    const params = new URLSearchParams();
    if (cleanCity) params.set("city", cleanCity);
    if (type && type !== "ALL") params.set("type", type);
    if (maxRent) params.set("maxRent", maxRent);
    router.push(`/properties${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-4xl rounded-3xl sm:rounded-full border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/5"
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center sm:gap-0">
        {/* City */}
        <div className="sm:col-span-4 flex items-center gap-3 rounded-2xl sm:rounded-full px-4 py-2.5 hover:bg-slate-50 transition-colors">
          <MapPin className="h-4 w-4 text-rose-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Location
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none cursor-pointer"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Type */}
        <div className="sm:col-span-3 flex items-center gap-3 rounded-2xl sm:rounded-none sm:border-l sm:border-slate-200 px-4 py-2.5 hover:bg-slate-50 transition-colors">
          <Home className="h-4 w-4 text-slate-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Home Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none cursor-pointer"
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Budget */}
        <div className="sm:col-span-3 flex items-center gap-3 rounded-2xl sm:rounded-none sm:border-l sm:border-slate-200 px-4 py-2.5 hover:bg-slate-50 transition-colors">
          <IndianRupee className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Max Monthly Rent
            </label>
            <select
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none cursor-pointer"
            >
              {BUDGETS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Submit */}
        <div className="sm:col-span-2 flex justify-end pl-1">
          <button
            type="submit"
            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl sm:rounded-full bg-rose-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-rose-600/25 hover:bg-rose-700 active:scale-[0.99] transition-all cursor-pointer"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </div>
      </div>
    </form>
  );
}
