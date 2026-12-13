import {
  AdminDashboardData,
  ChatMessage,
  InspectionTask,
  InspectorDashboardData,
  Lease,
  MaintenanceTicket,
  OwnerDashboardData,
  Property,
  RenterDashboardData,
  ServiceDashboardData,
  User,
  WorkflowRequest,
} from "@/types/rentify";

const rawBase = process.env.NEXT_PUBLIC_API_URL || "/api";

export const API_BASE_URL = rawBase.endsWith("/api")
  ? rawBase
  : `${rawBase.replace(/\/$/, "")}/api`;

const TOKEN_KEY = "rentify_auth_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const msg =
      (data?.error as string) ||
      (data?.message as string) ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return data as T;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export const authApi = {
  login: (payload: { username: string; password: string; role?: string }) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  register: (payload: {
    firstName: string;
    lastName?: string;
    email: string;
    password: string;
    role: string;
    phone?: string;
  }) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMe: () => request<User>("/auth/me"),

  sendEmailOtp: (email: string) =>
    request<{ message: string; email: string; devOtp?: string }>(
      "/auth/email-otp/send",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    ),

  verifyEmailOtp: (email: string, otp: string) =>
    request<AuthResponse>("/auth/email-otp/verify", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    }),
};

export const propertiesApi = {
  list: (filters?: {
    city?: string;
    type?: string;
    minRent?: number;
    maxRent?: number;
  }) => {
    const params = new URLSearchParams();
    if (filters?.city) params.set("city", filters.city);
    if (filters?.type && filters.type !== "ALL") params.set("type", filters.type);
    if (filters?.minRent) params.set("minRent", String(filters.minRent));
    if (filters?.maxRent) params.set("maxRent", String(filters.maxRent));
    const qs = params.toString();
    return request<Property[]>(`/properties${qs ? `?${qs}` : ""}`);
  },

  getById: (id: string) => request<Property>(`/properties/${id}`),

  create: (payload: {
    title: string;
    description: string;
    address: string;
    city: string;
    rent: number;
    bedrooms: number;
    bathrooms: number;
    type: string;
    pincode?: string;
    amenities: string[];
    images: string[];
  }) =>
    request<Property>("/properties", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: Partial<Property>) =>
    request<Property>(`/properties/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    request<{ message: string }>(`/properties/${id}`, {
      method: "DELETE",
    }),
};

export const dashboardApi = {
  getOwner: () => request<OwnerDashboardData>("/dashboard/owner"),
  getRenter: () => request<RenterDashboardData>("/dashboard/renter"),
  getService: () => request<ServiceDashboardData>("/dashboard/service"),
  getInspector: () => request<InspectorDashboardData>("/dashboard/inspector"),
  getAdmin: () => request<AdminDashboardData>("/dashboard/admin"),
};

export const workflowApi = {
  create: (payload: {
    type: "LEASE_APPROVAL" | "TOUR_REQUEST";
    propertyId: string;
    notes?: string;
  }) =>
    request<WorkflowRequest>("/workflow", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getAdminRequests: () => request<WorkflowRequest[]>("/workflow/admin"),

  updateStatus: (
    id: string,
    payload: {
      status: string;
      assignedInspector?: string;
      notes?: string;
      reason?: string;
    }
  ) =>
    request<WorkflowRequest>(`/workflow/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

export const maintenanceApi = {
  list: () => request<MaintenanceTicket[]>("/maintenance"),

  create: (payload: {
    property: string;
    title: string;
    description: string;
    priority: "LOW" | "MEDIUM" | "HIGH";
    category?: string;
  }) =>
    request<MaintenanceTicket>("/maintenance", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateStatus: (
    id: string,
    payload: { status?: string; assignedTo?: string }
  ) =>
    request<MaintenanceTicket>(`/maintenance/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

export const usersApi = {
  getInspectors: () => request<User[]>("/users/inspectors"),
  getServiceProviders: () => request<User[]>("/users/service-providers"),
};

export const chatApi = {
  send: (receiverId: string, text: string) =>
    request<ChatMessage>("/chat/send", {
      method: "POST",
      body: JSON.stringify({ receiverId, text }),
    }),

  getConversation: (otherUserId: string) =>
    request<ChatMessage[]>(`/chat/conversation/${otherUserId}`),

  getAdminConversations: () =>
    request<
      Array<{
        user: User;
        lastMessage: string;
        time: string;
        unread: boolean;
      }>
    >("/chat/conversations"),

  markAsRead: (senderId: string) =>
    request<{ message: string }>(`/chat/read/${senderId}`, {
      method: "PATCH",
    }),
};

export const inspectionsApi = {
  list: () => request<InspectionTask[]>("/inspections"),
  update: (id: string, payload: Partial<InspectionTask>) =>
    request<InspectionTask>(`/inspections/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

export interface LedgerItem {
  id: string;
  leaseId: string;
  month: string;
  propertyTitle: string;
  amount: number;
  status: "PAID" | "DUE";
  method?: string;
  paidAt?: string;
  txId?: string;
}

export const paymentsApi = {
  list: () => request<LedgerItem[]>("/payments"),
  pay: (paymentId: string, method: "UPI" | "Card" | "NetBanking") =>
    request<LedgerItem>("/payments", {
      method: "POST",
      body: JSON.stringify({ paymentId, method }),
    }),
};

export const leasesApi = {
  list: () => request<Array<Lease & { signedAt?: string | null }>>("/leases"),
  sign: (leaseId: string) =>
    request<{ leaseId: string; signedAt: string }>("/leases", {
      method: "PATCH",
      body: JSON.stringify({ leaseId }),
    }),
};

export const healthApi = {
  check: () =>
    request<{ status: string; dbState?: string; engine?: string }>("/health"),
};
