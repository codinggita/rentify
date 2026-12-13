import { NextRequest, NextResponse } from "next/server";
import { getDb, newId, rowToProperty, rowToTicket } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";
import { emitLiveEvent } from "@/lib/server/events";

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  let rows: Record<string, unknown>[] = [];
  if (user.role === "RENTER") {
    rows = db
      .prepare(
        "SELECT * FROM maintenance_tickets WHERE renterId = ? ORDER BY createdAt DESC"
      )
      .all(user.id);
  } else if (user.role === "SERVICE") {
    rows = db
      .prepare(
        "SELECT * FROM maintenance_tickets WHERE assignedToId = ? OR status = 'OPEN' ORDER BY createdAt DESC"
      )
      .all(user.id);
  } else if (user.role === "OWNER") {
    rows = db
      .prepare(`
        SELECT mt.* FROM maintenance_tickets mt
        JOIN properties p ON mt.propertyId = p.id
        WHERE p.ownerId = ?
        ORDER BY mt.createdAt DESC
      `)
      .all(user.id);
  } else {
    rows = db
      .prepare("SELECT * FROM maintenance_tickets ORDER BY createdAt DESC")
      .all();
  }

  return NextResponse.json(rows.map(rowToTicket));
}

export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const propertyId = String(body.property || body.propertyId || "");
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const priority = String(body.priority || "MEDIUM").toUpperCase();
    const category = String(body.category || "Maintenance");

    if (!propertyId || !title || !description) {
      return NextResponse.json(
        { error: "Property, title, and description are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = newId("tkt");
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO maintenance_tickets (id, propertyId, renterId, assignedToId, title, description, status, category, priority, createdAt, updatedAt)
      VALUES (?, ?, ?, NULL, ?, ?, 'OPEN', ?, ?, ?, ?)
    `).run(id, propertyId, user.id, title, description, category, priority, now, now);

    const prop = rowToProperty(
      db.prepare("SELECT * FROM properties WHERE id = ?").get(propertyId)
    );

    emitLiveEvent({
      event: "new_service_request",
      title: "New Maintenance Ticket",
      message: `${title} (${priority}) at ${prop?.title || "property"}.`,
      targetRole: "ADMIN",
    });

    const created = rowToTicket(
      db.prepare("SELECT * FROM maintenance_tickets WHERE id = ?").get(id)!
    );
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create ticket" },
      { status: 400 }
    );
  }
}
