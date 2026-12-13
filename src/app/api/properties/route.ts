import { NextRequest, NextResponse } from "next/server";
import { getDb, newId, rowToProperty } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";
import { emitLiveEvent } from "@/lib/server/events";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const city = searchParams.get("city")?.trim() || "";
    const type = searchParams.get("type")?.trim().toUpperCase() || "";
    const minRent = Number(searchParams.get("minRent") || 0);
    const maxRent = Number(searchParams.get("maxRent") || 0);

    const db = getDb();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (city) {
      conditions.push("LOWER(city) LIKE ?");
      params.push(`%${city.toLowerCase()}%`);
    }
    if (type && type !== "ALL") {
      conditions.push("type = ?");
      params.push(type);
    }
    if (minRent > 0) {
      conditions.push("rent >= ?");
      params.push(minRent);
    }
    if (maxRent > 0) {
      conditions.push("rent <= ?");
      params.push(maxRent);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = db
      .prepare(`SELECT * FROM properties ${where} ORDER BY createdAt DESC`)
      .all(...params);

    const properties = rows.map(rowToProperty).filter(Boolean);
    return NextResponse.json(properties);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch properties" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "OWNER" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only Property Owners can submit listings" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const address = String(body.address || "").trim();
    const city = String(body.city || "").trim();
    const rent = Number(body.rent || 0);

    if (!title || !description || !address || !city || !rent) {
      return NextResponse.json(
        { error: "Title, description, address, city, and rent are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const propId = newId("prop");
    const wfId = newId("wf");
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO properties (id, title, description, address, city, pincode, rent, bedrooms, bathrooms, type, isAvailable, status, amenitiesJson, imagesJson, ownerId, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'PENDING_INSPECTION', ?, ?, ?, ?)
    `).run(
      propId,
      title,
      description,
      address,
      city,
      String(body.pincode || ""),
      rent,
      Number(body.bedrooms || 2),
      Number(body.bathrooms || 2),
      String(body.type || "APARTMENT").toUpperCase(),
      JSON.stringify(Array.isArray(body.amenities) ? body.amenities : []),
      JSON.stringify(Array.isArray(body.images) ? body.images : []),
      user.id,
      now
    );

    db.prepare(`
      INSERT INTO workflow_requests (id, type, status, propertyId, requesterId, assignedInspectorId, notes, createdAt, updatedAt)
      VALUES (?, 'LEASE_APPROVAL', 'PENDING', ?, ?, NULL, 'Owner submitted listing for physical safety & title inspection.', ?, ?)
    `).run(wfId, propId, user.id, now, now);

    emitLiveEvent({
      event: "new_listing_request",
      title: "New Property Verification Request",
      message: `${title} in ${city} submitted for field inspection.`,
      targetRole: "ADMIN",
    });

    const created = rowToProperty(
      db.prepare("SELECT * FROM properties WHERE id = ?").get(propId)
    );
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create property" },
      { status: 400 }
    );
  }
}
