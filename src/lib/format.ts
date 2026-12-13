import { UserRole } from "@/types/rentify";

export function formatINR(amount: number | undefined | null): string {
  const safe = Number.isFinite(amount) ? Number(amount) : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatIndianDate(dateStr?: string | Date | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getDisplayName(
  entity?:
    | { name?: string; firstName?: string; lastName?: string; email?: string; username?: string }
    | string
    | null
): string {
  if (!entity) return "Unassigned";
  if (typeof entity === "string") return entity;
  if (entity.name && entity.name.trim()) return entity.name.trim();
  const combined = `${entity.firstName || ""} ${entity.lastName || ""}`.trim();
  return combined || entity.username || entity.email || "User";
}

export interface StatusMeta {
  label: string;
  badgeClass: string;
  dotClass: string;
}

export function getStatusMeta(status?: string): StatusMeta {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "AVAILABLE":
    case "INSPECTED":
    case "ACTIVE":
    case "RESOLVED":
    case "COMPLETED":
    case "CONFIRMED":
    case "PAID":
      return {
        label: s.replaceAll("_", " "),
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dotClass: "bg-emerald-500",
      };
    case "IN_PROGRESS":
    case "ASSIGNED":
    case "ADMIN_REVIEWED":
    case "DETAILS_SENT":
      return {
        label: s.replaceAll("_", " "),
        badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
        dotClass: "bg-indigo-500",
      };
    case "PENDING":
    case "PENDING_INSPECTION":
    case "OPEN":
      return {
        label: s.replaceAll("_", " "),
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
        dotClass: "bg-amber-500",
      };
    case "REJECTED":
    case "TERMINATED":
    case "EXPIRED":
    case "HIGH":
      return {
        label: s.replaceAll("_", " "),
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
        dotClass: "bg-rose-500",
      };
    case "BOOKED":
      return {
        label: "LEASED",
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
        dotClass: "bg-slate-500",
      };
    default:
      return {
        label: s ? s.replaceAll("_", " ") : "STATUS",
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
        dotClass: "bg-slate-400",
      };
  }
}

export interface RoleMeta {
  role: UserRole;
  label: string;
  shortLabel: string;
  headline: string;
  problemSolved: string;
  demoUsername: string;
  demoPassword: string;
  accentBg: string;
  accentText: string;
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  RENTER: {
    role: "RENTER",
    label: "Tenant / Renter",
    shortLabel: "Tenant",
    headline: "Verified homes, zero brokerage, transparent rent & repairs",
    problemSolved:
      "Eliminates fake listings, 1-month broker commissions, lost rent receipts, and unanswered WhatsApp repair texts.",
    demoUsername: "amit.kumar",
    demoPassword: "password123",
    accentBg: "bg-rose-50",
    accentText: "text-rose-700",
  },
  OWNER: {
    role: "OWNER",
    label: "Property Owner",
    shortLabel: "Owner",
    headline: "Automated occupancy, vetted tenants & live upkeep visibility",
    problemSolved:
      "Replaces scattered Excel spreadsheets, unreliable middlemen, and blind repair bills with a verified portfolio ledger.",
    demoUsername: "priya.mehta",
    demoPassword: "password123",
    accentBg: "bg-emerald-50",
    accentText: "text-emerald-700",
  },
  INSPECTOR: {
    role: "INSPECTOR",
    label: "Field Inspector",
    shortLabel: "Inspector",
    headline: "Physical 25-point property audits before a home goes live",
    problemSolved:
      "Solves the rental trust deficit by verifying safety, plumbing, ownership, and move-in condition on-site.",
    demoUsername: "deepak.rao",
    demoPassword: "password123",
    accentBg: "bg-indigo-50",
    accentText: "text-indigo-700",
  },
  SERVICE: {
    role: "SERVICE",
    label: "Service Provider",
    shortLabel: "Technician",
    headline: "Structured work orders with clear priority SLAs & dispatch",
    problemSolved:
      "Replaces ad-hoc phone calls with verified property addresses, issue descriptions, and instant job status updates.",
    demoUsername: "suresh.mistry",
    demoPassword: "password123",
    accentBg: "bg-amber-50",
    accentText: "text-amber-700",
  },
  ADMIN: {
    role: "ADMIN",
    label: "Trust & Ops Admin",
    shortLabel: "Admin",
    headline: "Central control tower orchestrating inspections, leases & SLAs",
    problemSolved:
      "Connects all 4 stakeholders in real time — dispatching inspectors to new listings and technicians to urgent tickets.",
    demoUsername: "arjun.admin",
    demoPassword: "adminpassword",
    accentBg: "bg-slate-900",
    accentText: "text-white",
  },
};
