import { NextRequest, NextResponse } from "next/server";
import { getDb, rowToProperty, rowToTicket } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";
import { emitLiveEvent } from "@/lib/server/events";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const status = body.status ? String(body.status).toUpperCase() : undefined;
    const assignedTo = body.assignedTo ? String(body.assignedTo) : undefined;

    const db = getDb();
    const existing = db
      .prepare("SELECT * FROM maintenance_tickets WHERE id = ?")
      .get(id);
    if (!existing) {
      return NextResponse.json({ message: "Ticket not found" }, { status: 404 });
    }

    const now = new Date().toISOString();
    const nextStatus = status || String(existing.status);
    const nextAssigned =
      assignedTo ||
      (existing.assignedToId ? String(existing.assignedToId) : null);

    db.prepare(`
      UPDATE maintenance_tickets
      SET status = ?, assignedToId = ?, updatedAt = ?
      WHERE id = ?
    `).run(nextStatus, nextAssigned, now, id);

    const prop = rowToProperty(
      db
        .prepare("SELECT * FROM properties WHERE id = ?")
        .get(String(existing.propertyId))
    );

    emitLiveEvent({
      event: "service_request_update",
      title: "Maintenance SLA Update",
      message: `${String(existing.title)} at ${
        prop?.title || "property"
      } is now ${nextStatus}.`,
      targetUserId: String(existing.renterId),
    });

    const updated = rowToTicket(
      db.prepare("SELECT * FROM maintenance_tickets WHERE id = ?").get(id)!
    );
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update ticket" },
      { status: 500 }
    );
  }
}
