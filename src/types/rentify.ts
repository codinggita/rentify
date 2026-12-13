export type UserRole = "RENTER" | "OWNER" | "INSPECTOR" | "SERVICE" | "ADMIN";

export interface User {
  id: string;
  _id?: string;
  firstName: string;
  lastName?: string;
  name?: string;
  username: string;
  email: string;
  role: UserRole;
  phone?: string;
  rating?: number;
  authProvider?: "local" | "google" | "email-otp" | "phone";
}

export type PropertyType = "APARTMENT" | "HOUSE" | "STUDIO" | "VILLA";
export type PropertyStatus =
  | "AVAILABLE"
  | "PENDING_INSPECTION"
  | "INSPECTED"
  | "BOOKED";

export interface PropertyOwnerSummary {
  _id?: string;
  id?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface Property {
  _id: string;
  id?: string;
  title: string;
  description: string;
  address: string;
  city: string;
  rent: number;
  bedrooms?: number;
  bathrooms?: number;
  type: PropertyType;
  isAvailable: boolean;
  status?: PropertyStatus;
  pincode?: string;
  addressDetails?: string;
  amenities: string[];
  images: string[];
  owner?: PropertyOwnerSummary | string;
  createdAt?: string;
  updatedAt?: string;
}

export type LeaseStatus = "ACTIVE" | "EXPIRED" | "TERMINATED";

export interface Lease {
  _id: string;
  property: Property;
  renter?: User | string;
  tenant?: User | string;
  owner?: User | string;
  startDate: string;
  endDate: string;
  rentAmount: number;
  status: LeaseStatus;
}

export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH";
export type TicketCategory =
  | "Maintenance"
  | "Financial Review"
  | "Lease Renewal"
  | "Property Inspection"
  | "Other";

export interface MaintenanceTicket {
  _id: string;
  property?: Property | null;
  renter?: User | string;
  assignedTo?: User | null;
  title: string;
  description: string;
  status: TicketStatus;
  category?: TicketCategory;
  priority: TicketPriority;
  createdAt?: string;
  updatedAt?: string;
}

export type WorkflowType = "LEASE_APPROVAL" | "TOUR_REQUEST";
export type WorkflowStatus =
  | "PENDING"
  | "ADMIN_REVIEWED"
  | "DETAILS_SENT"
  | "CONFIRMED"
  | "ASSIGNED"
  | "COMPLETED"
  | "REJECTED";

export interface WorkflowRequest {
  _id: string;
  type: WorkflowType;
  status: WorkflowStatus;
  property?: Property | null;
  requester?: User | string;
  assignedInspector?: User | null;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InspectionTask {
  _id: string;
  property?: Property | null;
  inspector?: User | null;
  type: "ROUTINE" | "MOVE_IN" | "MOVE_OUT" | "EMERGENCY";
  status: "PENDING" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED";
  scheduledDate: string;
  notes?: string;
  report?: string;
}

export interface ChatMessage {
  _id: string;
  sender: User | string;
  receiver: User | string;
  text: string;
  isRead?: boolean;
  createdAt?: string;
  timestamp?: string;
}

export interface OwnerDashboardData {
  analytics: {
    totalRevenue?: number;
    occupancyRate?: number;
    activeProperties?: number;
    pendingMaintenance?: number;
  };
  properties: Property[];
  maintenanceTickets: MaintenanceTicket[];
  workflowRequests?: WorkflowRequest[];
  messages?: ChatMessage[];
  userId?: string;
}

export interface RenterDashboardData {
  lease: Lease | null;
  maintenanceTickets: MaintenanceTicket[];
  workflowRequests?: WorkflowRequest[];
  properties: Property[];
  userId?: string;
}

export interface ServiceDashboardData {
  availableRequests: MaintenanceTicket[];
  activeSchedule: MaintenanceTicket[];
  history: MaintenanceTicket[];
  userId?: string;
}

export interface InspectorDashboardData {
  pendingInspections: WorkflowRequest[];
  schedule: WorkflowRequest[];
  history: WorkflowRequest[];
  userId?: string;
}

export interface AdminDashboardData {
  stats: {
    users: number;
    properties: number;
    revenue: number;
    alerts: number;
  };
  recentTickets: MaintenanceTicket[];
  workflowRequests: WorkflowRequest[];
  users: User[];
  activeLeases: Lease[];
}

export interface LiveNotification {
  id: string;
  event: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}
