import { NextRequest, NextResponse } from "next/server";
import { getDb, rowToProperty } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  const row = db.prepare("SELECT * FROM properties WHERE id = ?").get(id);
  if (!row) {
    return NextResponse.json({ message: "Property not found" }, { status: 404 });
  }
  return NextResponse.json(rowToProperty(row));
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const existing = db.prepare("SELECT * FROM properties WHERE id = ?").get(id);
  if (!existing) {
    return NextResponse.json({ message: "Property not found" }, { status: 404 });
  }
  if (String(existing.ownerId) !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  db.prepare(`
    UPDATE properties
    SET title = COALESCE(?, title),
        description = COALESCE(?, description),
        rent = COALESCE(?, rent),
        status = COALESCE(?, status),
        isAvailable = COALESCE(?, isAvailable)
    WHERE id = ?
  `).run(
    body.title ?? null,
    body.description ?? null,
    body.rent ?? null,
    body.status ?? null,
    body.isAvailable !== undefined ? (body.isAvailable ? 1 : 0) : null,
    id
  );

  const updated = rowToProperty(
    db.prepare("SELECT * FROM properties WHERE id = ?").get(id)
  );
  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const existing = db.prepare("SELECT * FROM properties WHERE id = ?").get(id);
  if (!existing) {
    return NextResponse.json({ message: "Property not found" }, { status: 404 });
  }
  if (String(existing.ownerId) !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  db.prepare("DELETE FROM properties WHERE id = ?").run(id);
  return NextResponse.json({ message: "Property deleted" });
}
