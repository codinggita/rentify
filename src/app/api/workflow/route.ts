import { NextRequest, NextResponse } from "next/server";
import { getDb, newId, rowToProperty, rowToWorkflow } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";
import { emitLiveEvent } from "@/lib/server/events";

export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const type = String(body.type || "TOUR_REQUEST").toUpperCase();
    const propertyId = String(body.propertyId || "");
    const notes = String(body.notes || "").trim();

    if (!propertyId) {
      return NextResponse.json(
        { error: "propertyId is required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = newId("wf");
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO workflow_requests (id, type, status, propertyId, requesterId, assignedInspectorId, notes, createdAt, updatedAt)
      VALUES (?, ?, 'PENDING', ?, ?, NULL, ?, ?, ?)
    `).run(id, type, propertyId, user.id, notes, now, now);

    const prop = rowToProperty(
      db.prepare("SELECT * FROM properties WHERE id = ?").get(propertyId)
    );

    emitLiveEvent({
      event: "new_listing_request",
      title: type === "TOUR_REQUEST" ? "New Guided Tour Request" : "New Verification Request",
      message: `${user.name} requested ${type.replaceAll("_", " ").toLowerCase()} for ${
        prop?.title || "a property"
      }.`,
      targetRole: "ADMIN",
    });

    const created = rowToWorkflow(
      db.prepare("SELECT * FROM workflow_requests WHERE id = ?").get(id)!
    );
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create request" },
      { status: 400 }
    );
  }
}
