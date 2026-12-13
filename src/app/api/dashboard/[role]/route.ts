import { NextRequest, NextResponse } from "next/server";
import {
  getDb,
  rowToLease,
  rowToMessage,
  rowToProperty,
  rowToTicket,
  rowToUser,
  rowToWorkflow,
} from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ role: string }> }
) {
  const { role } = await context.params;
  const normalizedRole = role.toLowerCase();
  const authUser = await getRequestUser(req);
  const db = getDb();

  if (normalizedRole === "owner") {
    const ownerId =
      authUser?.id ||
      String(
        db.prepare("SELECT id FROM users WHERE role = 'OWNER' LIMIT 1").get()?.id ||
          ""
      );
    const propRows = db
      .prepare("SELECT * FROM properties WHERE ownerId = ? ORDER BY createdAt DESC")
      .all(ownerId);
    const properties = propRows.map(rowToProperty).filter(Boolean);
    const propIds = properties.map((p) => p!._id);

    const totalRevenue = properties.reduce(
      (sum, p) => sum + (!p!.isAvailable && p!.status === "BOOKED" ? p!.rent : 0),
      0
    );
    const occupiedCount = properties.filter(
      (p) => !p!.isAvailable && p!.status === "BOOKED"
    ).length;
    const occupancyRate = properties.length
      ? Math.round((occupiedCount / properties.length) * 100)
      : 0;

    let ticketRows: Record<string, unknown>[] = [];
    if (propIds.length) {
      const placeholders = propIds.map(() => "?").join(",");
      ticketRows = db
        .prepare(
          `SELECT * FROM maintenance_tickets WHERE propertyId IN (${placeholders}) ORDER BY createdAt DESC LIMIT 15`
        )
        .all(...propIds);
    }
    const maintenanceTickets = ticketRows.map(rowToTicket);
    const pendingMaintenance = maintenanceTickets.filter(
      (t) => t.status === "OPEN"
    ).length;

    const wfRows = db
      .prepare(
        "SELECT * FROM workflow_requests WHERE requesterId = ? ORDER BY createdAt DESC"
      )
      .all(ownerId);
    const msgRows = db
      .prepare(
        "SELECT * FROM messages WHERE senderId = ? OR receiverId = ? ORDER BY createdAt DESC LIMIT 20"
      )
      .all(ownerId, ownerId);

    return NextResponse.json({
      analytics: {
        totalRevenue,
        occupancyRate,
        activeProperties: properties.length,
        pendingMaintenance,
      },
      properties,
      maintenanceTickets,
      workflowRequests: wfRows.map(rowToWorkflow),
      messages: msgRows.map(rowToMessage),
      userId: ownerId,
    });
  }

  if (normalizedRole === "renter") {
    const renterId =
      authUser?.id ||
      String(
        db.prepare("SELECT id FROM users WHERE role = 'RENTER' LIMIT 1").get()
          ?.id || ""
      );

    const leaseRow = db
      .prepare(
        "SELECT * FROM leases WHERE renterId = ? AND status = 'ACTIVE' ORDER BY createdAt DESC LIMIT 1"
      )
      .get(renterId);
    const lease = leaseRow ? rowToLease(leaseRow) : null;

    const ticketRows = lease
      ? db
          .prepare(
            "SELECT * FROM maintenance_tickets WHERE propertyId = ? OR renterId = ? ORDER BY createdAt DESC LIMIT 15"
          )
          .all(lease.property._id, renterId)
      : db
          .prepare(
            "SELECT * FROM maintenance_tickets WHERE renterId = ? ORDER BY createdAt DESC LIMIT 15"
          )
          .all(renterId);

    const wfRows = db
      .prepare(
        "SELECT * FROM workflow_requests WHERE requesterId = ? ORDER BY createdAt DESC"
      )
      .all(renterId);

    const suggestedRows = db
      .prepare(
        "SELECT * FROM properties WHERE isAvailable = 1 ORDER BY createdAt DESC LIMIT 2"
      )
      .all();

    return NextResponse.json({
      lease,
      maintenanceTickets: ticketRows.map(rowToTicket),
      workflowRequests: wfRows.map(rowToWorkflow),
      properties: suggestedRows.map(rowToProperty).filter(Boolean),
      userId: renterId,
    });
  }

  if (normalizedRole === "service") {
    const serviceId =
      authUser?.id ||
      String(
        db.prepare("SELECT id FROM users WHERE role = 'SERVICE' LIMIT 1").get()
          ?.id || ""
      );

    const availableRows = db
      .prepare(
        "SELECT * FROM maintenance_tickets WHERE status = 'OPEN' ORDER BY createdAt DESC LIMIT 15"
      )
      .all();
    const activeRows = db
      .prepare(
        "SELECT * FROM maintenance_tickets WHERE assignedToId = ? AND status IN ('OPEN', 'IN_PROGRESS') ORDER BY createdAt DESC"
      )
      .all(serviceId);
    const historyRows = db
      .prepare(
        "SELECT * FROM maintenance_tickets WHERE assignedToId = ? AND status = 'RESOLVED' ORDER BY updatedAt DESC LIMIT 15"
      )
      .all(serviceId);

    return NextResponse.json({
      availableRequests: availableRows.map(rowToTicket),
      activeSchedule: activeRows.map(rowToTicket),
      history: historyRows.map(rowToTicket),
      userId: serviceId,
    });
  }

  if (normalizedRole === "inspector") {
    const inspectorId =
      authUser?.id ||
      String(
        db
          .prepare("SELECT id FROM users WHERE role = 'INSPECTOR' LIMIT 1")
          .get()?.id || ""
      );

    const scheduleRows = db
      .prepare(
        "SELECT * FROM workflow_requests WHERE assignedInspectorId = ? AND status = 'ASSIGNED' ORDER BY updatedAt DESC"
      )
      .all(inspectorId);
    const historyRows = db
      .prepare(
        "SELECT * FROM workflow_requests WHERE assignedInspectorId = ? AND status = 'COMPLETED' ORDER BY updatedAt DESC LIMIT 15"
      )
      .all(inspectorId);

    return NextResponse.json({
      pendingInspections: [],
      schedule: scheduleRows.map(rowToWorkflow),
      history: historyRows.map(rowToWorkflow),
      userId: inspectorId,
    });
  }

  if (normalizedRole === "admin") {
    const usersCount = Number(
      db.prepare("SELECT COUNT(*) as cnt FROM users").get()?.cnt || 0
    );
    const propertiesCount = Number(
      db.prepare("SELECT COUNT(*) as cnt FROM properties").get()?.cnt || 0
    );
    const leaseRows = db
      .prepare("SELECT * FROM leases ORDER BY createdAt DESC")
      .all();
    const activeLeases = leaseRows
      .map(rowToLease)
      .filter(Boolean)
      .slice(0, 6);
    const revenue = leaseRows.reduce(
      (sum, l) => sum + Number(l.rentAmount || 0),
      0
    );

    const recentTicketRows = db
      .prepare(
        "SELECT * FROM maintenance_tickets ORDER BY createdAt DESC LIMIT 15"
      )
      .all();
    const wfRows = db
      .prepare("SELECT * FROM workflow_requests ORDER BY createdAt DESC")
      .all();
    const userRows = db
      .prepare("SELECT * FROM users ORDER BY createdAt DESC LIMIT 20")
      .all();

    const pendingWfCount = wfRows.filter(
      (w) => String(w.status) === "PENDING"
    ).length;
    const openTicketsCount = recentTicketRows.filter(
      (t) => String(t.status) === "OPEN"
    ).length;

    return NextResponse.json({
      stats: {
        users: usersCount,
        properties: propertiesCount,
        revenue,
        alerts: pendingWfCount + openTicketsCount,
      },
      recentTickets: recentTicketRows.map(rowToTicket),
      workflowRequests: wfRows.map(rowToWorkflow),
      users: userRows.map(rowToUser).filter(Boolean),
      activeLeases,
    });
  }

  return NextResponse.json({ error: "Unknown dashboard role" }, { status: 404 });
}
