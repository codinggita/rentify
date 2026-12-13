import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import {
  ChatMessage,
  Lease,
  MaintenanceTicket,
  Property,
  User,
  UserRole,
  WorkflowRequest,
} from "@/types/rentify";

let dbInstance: DatabaseSync | null = null;
let seeded = false;

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function resolveDbPath(): string {
  // Vercel Serverless Functions have a read-only filesystem except /tmp
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const tmpDir = path.join(os.tmpdir(), "rentify-data");
    fs.mkdirSync(tmpDir, { recursive: true });
    return path.join(tmpDir, "rentify.db");
  }
  const localDir = path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(localDir, { recursive: true });
    return path.join(localDir, "rentify.db");
  } catch {
    const tmpDir = path.join(os.tmpdir(), "rentify-data");
    fs.mkdirSync(tmpDir, { recursive: true });
    return path.join(tmpDir, "rentify.db");
  }
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    const dbPath = resolveDbPath();
    dbInstance = new DatabaseSync(dbPath);
    dbInstance.exec("PRAGMA journal_mode = WAL;");
    dbInstance.exec("PRAGMA foreign_keys = ON;");
    initSchema(dbInstance);
  }
  if (!seeded) {
    seedIfEmpty(dbInstance);
    seeded = true;
  }
  return dbInstance;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      firstName TEXT NOT NULL,
      lastName TEXT DEFAULT '',
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'RENTER',
      phone TEXT DEFAULT '',
      rating REAL DEFAULT 4.8,
      authProvider TEXT DEFAULT 'local',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      pincode TEXT DEFAULT '',
      rent INTEGER NOT NULL,
      bedrooms INTEGER DEFAULT 2,
      bathrooms INTEGER DEFAULT 2,
      type TEXT NOT NULL DEFAULT 'APARTMENT',
      isAvailable INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'PENDING_INSPECTION',
      amenitiesJson TEXT NOT NULL DEFAULT '[]',
      imagesJson TEXT NOT NULL DEFAULT '[]',
      ownerId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (ownerId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS leases (
      id TEXT PRIMARY KEY,
      propertyId TEXT NOT NULL,
      renterId TEXT NOT NULL,
      startDate TEXT NOT NULL,
      endDate TEXT NOT NULL,
      rentAmount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      signedAt TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (propertyId) REFERENCES properties(id),
      FOREIGN KEY (renterId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS maintenance_tickets (
      id TEXT PRIMARY KEY,
      propertyId TEXT NOT NULL,
      renterId TEXT NOT NULL,
      assignedToId TEXT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN',
      category TEXT DEFAULT 'Maintenance',
      priority TEXT NOT NULL DEFAULT 'MEDIUM',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (propertyId) REFERENCES properties(id),
      FOREIGN KEY (renterId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS workflow_requests (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      propertyId TEXT NOT NULL,
      requesterId TEXT NOT NULL,
      assignedInspectorId TEXT,
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (propertyId) REFERENCES properties(id),
      FOREIGN KEY (requesterId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      leaseId TEXT NOT NULL,
      tenantId TEXT NOT NULL,
      propertyId TEXT NOT NULL,
      monthLabel TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'DUE',
      paymentMethod TEXT DEFAULT '',
      transactionId TEXT DEFAULT '',
      dueDate TEXT NOT NULL,
      paidAt TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (leaseId) REFERENCES leases(id),
      FOREIGN KEY (tenantId) REFERENCES users(id),
      FOREIGN KEY (propertyId) REFERENCES properties(id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      senderId TEXT NOT NULL,
      receiverId TEXT NOT NULL,
      text TEXT NOT NULL,
      isRead INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (senderId) REFERENCES users(id),
      FOREIGN KEY (receiverId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS email_otps (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      otp TEXT NOT NULL,
      expiresAt TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const row = db.prepare("SELECT COUNT(*) as cnt FROM users").get();
  if (row && Number(row.cnt) > 0) return;

  const now = new Date().toISOString();
  const userHash = bcrypt.hashSync("password123", 10);
  const adminHash = bcrypt.hashSync("adminpassword", 10);

  const insertUser = db.prepare(`
    INSERT INTO users (id, firstName, lastName, username, email, passwordHash, role, phone, rating, authProvider, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'local', ?)
  `);

  const seedUsers: Array<[string, string, string, string, string, string, UserRole, string, number]> = [
    ["usr-admin-1", "Arjun", "Sharma", "arjun.admin", "admin@rentify.com", adminHash, "ADMIN", "+91 99000 11223", 5.0],
    ["usr-owner-1", "Priya", "Mehta", "priya.mehta", "owner@example.com", userHash, "OWNER", "+91 98204 88210", 4.9],
    ["usr-owner-2", "Rajesh", "Patel", "rajesh.patel", "rajesh.patel@example.com", userHash, "OWNER", "+91 98250 77321", 4.8],
    ["usr-owner-3", "Sunita", "Verma", "sunita.verma", "sunita.verma@example.com", userHash, "OWNER", "+91 98110 66234", 4.7],
    ["usr-renter-1", "Amit", "Kumar", "amit.kumar", "tenant@example.com", userHash, "RENTER", "+91 98201 44120", 4.9],
    ["usr-renter-2", "Sneha", "Joshi", "sneha.joshi", "sneha.joshi@example.com", userHash, "RENTER", "+91 98455 12890", 4.8],
    ["usr-inspector-1", "Deepak", "Rao", "deepak.rao", "deepak.inspector@example.com", userHash, "INSPECTOR", "+91 98450 33112", 4.9],
    ["usr-inspector-2", "Meena", "Iyer", "meena.iyer", "meena.inspector@example.com", userHash, "INSPECTOR", "+91 98400 22891", 4.9],
    ["usr-service-1", "Suresh", "Plumber", "suresh.mistry", "suresh.service@example.com", userHash, "SERVICE", "+91 98765 43210", 4.8],
    ["usr-service-2", "Ravi", "Electrician", "ravi.electrician", "ravi.service@example.com", userHash, "SERVICE", "+91 98123 55432", 4.7],
  ];

  for (const u of seedUsers) {
    insertUser.run(...u, now);
  }

  const insertProp = db.prepare(`
    INSERT INTO properties (id, title, description, address, city, pincode, rent, bedrooms, bathrooms, type, isAvailable, status, amenitiesJson, imagesJson, ownerId, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedProps: Array<[string, string, string, string, string, string, number, number, number, string, number, string, string[], string[], string]> = [
    [
      "prop-1",
      "Riverside Court 2BHK",
      "Sunlit 2BHK apartment with a river-facing balcony, modular kitchen, biometric main lock, and zero-brokerage direct owner lease. Inspected and certified for electrical & plumbing safety.",
      "302, Riverside Towers, Andheri West",
      "Mumbai",
      "400053",
      72000,
      2,
      2,
      "APARTMENT",
      1,
      "AVAILABLE",
      ["Parking", "Gym", "24x7 Security", "Modular Kitchen", "Power Backup"],
      [
        "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop&q=80",
      ],
      "usr-owner-1",
    ],
    [
      "prop-2",
      "Skyline Lofts #402",
      "Modern 2BHK apartment with panoramic city views along SG Highway, fully furnished with inverter ACs, high-speed fiber readiness, and dedicated covered parking.",
      "1248, SG Highway, Prahlad Nagar",
      "Ahmedabad",
      "380015",
      28000,
      2,
      2,
      "APARTMENT",
      0,
      "BOOKED",
      ["WiFi", "Parking", "Gym", "Swimming Pool", "Lift"],
      [
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&auto=format&fit=crop&q=80",
      ],
      "usr-owner-1",
    ],
    [
      "prop-3",
      "The Grandview Residency Villa",
      "Spacious 3BHK gated villa minutes from ITPL Tech Park, featuring a private lawn, rainwater harvesting, modular kitchen, and 24-hour guarded entry.",
      "45, Whitefield Main Road, ITPL Back Gate",
      "Bengaluru",
      "560066",
      55000,
      3,
      3,
      "VILLA",
      1,
      "AVAILABLE",
      ["Garden", "Parking", "Security", "Pet Friendly", "Clubhouse"],
      [
        "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1200&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80",
      ],
      "usr-owner-2",
    ],
    [
      "prop-4",
      "Pearl Studio Nest",
      "Thoughtfully designed smart studio in Hinjewadi Phase 1 built for IT professionals. Includes work desk, split AC, washer-dryer, and instant digital lease onboarding.",
      "Plot 7, Hinjewadi Phase 1",
      "Pune",
      "411057",
      14000,
      1,
      1,
      "STUDIO",
      1,
      "AVAILABLE",
      ["WiFi", "AC", "Work Desk", "CCTV", "Housekeeping"],
      [
        "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1200&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&auto=format&fit=crop&q=80",
      ],
      "usr-owner-3",
    ],
    [
      "prop-5",
      "Koramangala Courtyard 2BHK",
      "Quiet tree-lined residential flat in 5th Block Koramangala with dual balconies, solar water heating, and walking distance to cafes and metro feeder routes.",
      "18, 5th Block, Koramangala",
      "Bengaluru",
      "560095",
      36000,
      2,
      2,
      "APARTMENT",
      1,
      "AVAILABLE",
      ["Balcony", "Parking", "Solar Heater", "Pet Friendly", "WiFi"],
      [
        "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&auto=format&fit=crop&q=80",
      ],
      "usr-owner-1",
    ],
    [
      "prop-6",
      "DLF Capital Greens Residence",
      "Corner 3BHK high-rise flat near Shivaji Marg with clubhouse access, EV charging slot, and verified fire-safety audit report.",
      "Tower C-904, Shivaji Marg, Moti Nagar",
      "Delhi NCR",
      "110015",
      44000,
      3,
      2,
      "HOUSE",
      0,
      "PENDING_INSPECTION",
      ["EV Charging", "Gym", "Park", "24x7 Water", "Security"],
      [
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&auto=format&fit=crop&q=80",
      ],
      "usr-owner-2",
    ],
  ];

  for (const p of seedProps) {
    insertProp.run(
      p[0],
      p[1],
      p[2],
      p[3],
      p[4],
      p[5],
      p[6],
      p[7],
      p[8],
      p[9],
      p[10],
      p[11],
      JSON.stringify(p[12]),
      JSON.stringify(p[13]),
      p[14],
      now
    );
  }

  db.prepare(`
    INSERT INTO leases (id, propertyId, renterId, startDate, endDate, rentAmount, status, signedAt, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "lease-1",
    "prop-2",
    "usr-renter-1",
    "2026-01-01T00:00:00.000Z",
    "2026-12-31T00:00:00.000Z",
    28000,
    "ACTIVE",
    "2026-01-01T10:00:00.000Z",
    now
  );

  db.prepare(`
    INSERT INTO leases (id, propertyId, renterId, startDate, endDate, rentAmount, status, signedAt, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "lease-2",
    "prop-3",
    "usr-renter-2",
    "2026-03-01T00:00:00.000Z",
    "2027-02-28T00:00:00.000Z",
    55000,
    "ACTIVE",
    "2026-03-01T10:00:00.000Z",
    now
  );

  const insertTicket = db.prepare(`
    INSERT INTO maintenance_tickets (id, propertyId, renterId, assignedToId, title, description, status, category, priority, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertTicket.run(
    "tkt-1",
    "prop-2",
    "usr-renter-1",
    "usr-service-1",
    "Kitchen Sink Trap Leak",
    "Water dripping under the stainless steel kitchen sink during dishwashing.",
    "IN_PROGRESS",
    "Maintenance",
    "HIGH",
    now,
    now
  );
  insertTicket.run(
    "tkt-2",
    "prop-3",
    "usr-renter-2",
    null,
    "Master Bedroom AC Not Cooling",
    "Split AC blower runs but compressor trips after 5 minutes.",
    "OPEN",
    "Maintenance",
    "HIGH",
    now,
    now
  );
  insertTicket.run(
    "tkt-3",
    "prop-4",
    "usr-renter-1",
    "usr-service-2",
    "Living Room LED Flickering",
    "Replaced faulty dimmer driver and checked earthing.",
    "RESOLVED",
    "Maintenance",
    "MEDIUM",
    now,
    now
  );

  const insertWf = db.prepare(`
    INSERT INTO workflow_requests (id, type, status, propertyId, requesterId, assignedInspectorId, notes, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertWf.run(
    "wf-1",
    "LEASE_APPROVAL",
    "ASSIGNED",
    "prop-6",
    "usr-owner-2",
    "usr-inspector-1",
    "Verify fire extinguisher, electrical panel, and ownership title.",
    now,
    now
  );
  insertWf.run(
    "wf-2",
    "TOUR_REQUEST",
    "PENDING",
    "prop-4",
    "usr-renter-1",
    null,
    "Interested in a Saturday morning guided viewing.",
    now,
    now
  );
  insertWf.run(
    "wf-3",
    "LEASE_APPROVAL",
    "COMPLETED",
    "prop-1",
    "usr-owner-1",
    "usr-inspector-1",
    "25-point physical audit passed. Approved for marketplace.",
    now,
    now
  );

  const insertPayment = db.prepare(`
    INSERT INTO payments (id, leaseId, tenantId, propertyId, monthLabel, amount, status, paymentMethod, transactionId, dueDate, paidAt, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPayment.run(
    "INV-2026-12",
    "lease-1",
    "usr-renter-1",
    "prop-2",
    "December 2026",
    28000,
    "DUE",
    "",
    "",
    "2026-12-05T00:00:00.000Z",
    null,
    now
  );
  insertPayment.run(
    "INV-2026-11",
    "lease-1",
    "usr-renter-1",
    "prop-2",
    "November 2026",
    28000,
    "PAID",
    "UPI · Rentify Escrow",
    "pay_RZP94821A",
    "2026-11-05T00:00:00.000Z",
    "2026-11-03T11:20:00.000Z",
    now
  );
  insertPayment.run(
    "INV-2026-10",
    "lease-1",
    "usr-renter-1",
    "prop-2",
    "October 2026",
    28000,
    "PAID",
    "NetBanking · Rentify Escrow",
    "pay_RZP88103K",
    "2026-10-05T00:00:00.000Z",
    "2026-10-02T09:15:00.000Z",
    now
  );

  const insertMsg = db.prepare(`
    INSERT INTO messages (id, senderId, receiverId, text, isRead, createdAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertMsg.run(
    "msg-1",
    "usr-renter-1",
    "usr-owner-1",
    "Hi Priya, I raised a ticket for the kitchen sink trap leak.",
    1,
    now
  );
  insertMsg.run(
    "msg-2",
    "usr-owner-1",
    "usr-renter-1",
    "Got it Amit! Suresh has been assigned and is on it.",
    0,
    now
  );
}

// ── ROW HYDRATORS ────────────────────────────────────────────────────────────

export function rowToUser(row?: Record<string, unknown> | null): User | null {
  if (!row) return null;
  const firstName = String(row.firstName || "");
  const lastName = String(row.lastName || "");
  return {
    id: String(row.id),
    _id: String(row.id),
    firstName,
    lastName,
    name: `${firstName} ${lastName}`.trim(),
    username: String(row.username),
    email: String(row.email),
    role: String(row.role) as UserRole,
    phone: row.phone ? String(row.phone) : undefined,
    rating: row.rating !== undefined ? Number(row.rating) : 4.8,
    authProvider: (row.authProvider as User["authProvider"]) || "local",
  };
}

export function getUserById(id?: unknown): User | null {
  if (!id) return null;
  const db = getDb();
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(String(id));
  return rowToUser(row);
}

export function rowToProperty(row?: Record<string, unknown> | null): Property | null {
  if (!row) return null;
  const owner = getUserById(row.ownerId);
  let amenities: string[] = [];
  let images: string[] = [];
  try {
    amenities = JSON.parse(String(row.amenitiesJson || "[]"));
  } catch {}
  try {
    images = JSON.parse(String(row.imagesJson || "[]"));
  } catch {}

  return {
    _id: String(row.id),
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    address: String(row.address),
    city: String(row.city),
    pincode: row.pincode ? String(row.pincode) : undefined,
    rent: Number(row.rent),
    bedrooms: Number(row.bedrooms || 2),
    bathrooms: Number(row.bathrooms || 2),
    type: String(row.type) as Property["type"],
    isAvailable: Boolean(row.isAvailable),
    status: String(row.status) as Property["status"],
    amenities,
    images,
    owner: owner
      ? {
          _id: owner.id,
          id: owner.id,
          name: owner.name,
          firstName: owner.firstName,
          lastName: owner.lastName,
          email: owner.email,
        }
      : String(row.ownerId),
    createdAt: String(row.createdAt),
  };
}

export function getPropertyById(id?: unknown): Property | null {
  if (!id) return null;
  const db = getDb();
  const row = db.prepare("SELECT * FROM properties WHERE id = ?").get(String(id));
  return rowToProperty(row);
}

export function rowToTicket(row: Record<string, unknown>): MaintenanceTicket {
  return {
    _id: String(row.id),
    property: getPropertyById(row.propertyId),
    renter: getUserById(row.renterId) || String(row.renterId),
    assignedTo: getUserById(row.assignedToId),
    title: String(row.title),
    description: String(row.description),
    status: String(row.status) as MaintenanceTicket["status"],
    category: (row.category as MaintenanceTicket["category"]) || "Maintenance",
    priority: String(row.priority) as MaintenanceTicket["priority"],
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

export function rowToWorkflow(row: Record<string, unknown>): WorkflowRequest {
  return {
    _id: String(row.id),
    type: String(row.type) as WorkflowRequest["type"],
    status: String(row.status) as WorkflowRequest["status"],
    property: getPropertyById(row.propertyId),
    requester: getUserById(row.requesterId) || String(row.requesterId),
    assignedInspector: getUserById(row.assignedInspectorId),
    notes: row.notes ? String(row.notes) : "",
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

export function rowToLease(row: Record<string, unknown>): Lease | null {
  const prop = getPropertyById(row.propertyId);
  if (!prop) return null;
  return {
    _id: String(row.id),
    property: prop,
    renter: getUserById(row.renterId) || String(row.renterId),
    startDate: String(row.startDate),
    endDate: String(row.endDate),
    rentAmount: Number(row.rentAmount),
    status: String(row.status) as Lease["status"],
  };
}

export function rowToMessage(row: Record<string, unknown>): ChatMessage {
  return {
    _id: String(row.id),
    sender: getUserById(row.senderId) || String(row.senderId),
    receiver: getUserById(row.receiverId) || String(row.receiverId),
    text: String(row.text),
    isRead: Boolean(row.isRead),
    createdAt: String(row.createdAt),
    timestamp: String(row.createdAt),
  };
}
