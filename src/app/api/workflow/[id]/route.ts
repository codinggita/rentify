import { NextRequest, NextResponse } from "next/server";
import { getDb, newId, rowToProperty, rowToWorkflow } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";
import { emitLiveEvent } from "@/lib/server/events";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getRequestUser(req);
    if (!user || (user.role !== "ADMIN" && user.role !== "INSPECTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const status = body.status ? String(body.status).toUpperCase() : undefined;
    const assignedInspector = body.assignedInspector
      ? String(body.assignedInspector)
      : undefined;
    const notes = body.notes ? String(body.notes) : undefined;

    const db = getDb();
    const existing = db
      .prepare("SELECT * FROM workflow_requests WHERE id = ?")
      .get(id);
    if (!existing) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    const now = new Date().toISOString();
    const nextStatus = status || String(existing.status);
    const nextInspector =
      assignedInspector ||
      (existing.assignedInspectorId ? String(existing.assignedInspectorId) : null);
    const nextNotes = notes ?? String(existing.notes || "");

    db.prepare(`
      UPDATE workflow_requests
      SET status = ?, assignedInspectorId = ?, notes = ?, updatedAt = ?
      WHERE id = ?
    `).run(nextStatus, nextInspector, nextNotes, now, id);

    const propertyId = String(existing.propertyId);
    const prop = rowToProperty(
      db.prepare("SELECT * FROM properties WHERE id = ?").get(propertyId)
    );

    // Side effects aligned with domain workflow:
    // 1. LEASE_APPROVAL completed by Inspector -> publish property as AVAILABLE
    if (
      nextStatus === "COMPLETED" &&
      String(existing.type) === "LEASE_APPROVAL"
    ) {
      db.prepare(
        "UPDATE properties SET status = 'AVAILABLE', isAvailable = 1 WHERE id = ?"
      ).run(propertyId);
    }

    // 2. TOUR_REQUEST assigned/confirmed -> create active lease & mark BOOKED
    if (
      nextStatus === "ASSIGNED" &&
      String(existing.type) === "TOUR_REQUEST" &&
      prop
    ) {
      const start = new Date();
      const end = new Date();
      end.setFullYear(end.getFullYear() + 1);
      const leaseId = newId("lease");
      db.prepare(`
        INSERT INTO leases (id, propertyId, renterId, startDate, endDate, rentAmount, status, signedAt, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', NULL, ?)
      `).run(
        leaseId,
        propertyId,
        String(existing.requesterId),
        start.toISOString(),
        end.toISOString(),
        prop.rent,
        now
      );
      db.prepare(
        "UPDATE properties SET status = 'BOOKED', isAvailable = 0 WHERE id = ?"
      ).run(propertyId);
    }

    if (nextStatus === "ASSIGNED" && nextInspector) {
      emitLiveEvent({
        event: "inspector_assigned",
        title: "Inspection Assignment",
        message: `Assigned to inspect ${prop?.title || "property"}.`,
        targetUserId: nextInspector,
      });
    } else if (nextStatus === "COMPLETED") {
      emitLiveEvent({
        event: "listing_status_update",
        title: "Property Certified & Live",
        message: `${prop?.title || "Property"} passed audit and is now AVAILABLE.`,
        targetUserId: String(existing.requesterId),
      });
    }

    const updated = rowToWorkflow(
      db.prepare("SELECT * FROM workflow_requests WHERE id = ?").get(id)!
    );
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}
