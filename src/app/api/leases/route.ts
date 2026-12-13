import { NextRequest, NextResponse } from "next/server";
import { getDb, rowToLease } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  const db = getDb();

  let rows: Record<string, unknown>[];
  if (user?.role === "RENTER") {
    rows = db
      .prepare("SELECT * FROM leases WHERE renterId = ? ORDER BY createdAt DESC")
      .all(user.id);
  } else if (user?.role === "OWNER") {
    rows = db
      .prepare(`
        SELECT l.* FROM leases l
        JOIN properties p ON l.propertyId = p.id
        WHERE p.ownerId = ?
        ORDER BY l.createdAt DESC
      `)
      .all(user.id);
  } else {
    rows = db.prepare("SELECT * FROM leases ORDER BY createdAt DESC").all();
  }

  const leases = rows.map((r) => {
    const hydrated = rowToLease(r);
    return hydrated ? { ...hydrated, signedAt: r.signedAt || null } : null;
  });

  return NextResponse.json(leases.filter(Boolean));
}

export async function PATCH(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const leaseId = String(body.leaseId || "");
  if (!leaseId) {
    return NextResponse.json(
      { error: "leaseId is required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const signedAt = new Date().toISOString();
  db.prepare("UPDATE leases SET signedAt = ? WHERE id = ?").run(
    signedAt,
    leaseId
  );

  return NextResponse.json({ leaseId, signedAt });
}
