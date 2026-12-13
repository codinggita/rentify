import { NextRequest, NextResponse } from "next/server";
import { getDb, newId, rowToUser } from "@/lib/server/db";
import { hashPassword, signToken } from "@/lib/server/auth";
import { emitLiveEvent } from "@/lib/server/events";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const firstName = String(body.firstName || "").trim();
    const lastName = String(body.lastName || "").trim();
    const email = String(body.email || "").toLowerCase().trim();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim();
    const role = String(body.role || "RENTER").toUpperCase().trim();

    if (!firstName || !email || !password) {
      return NextResponse.json(
        { error: "First name, email, and password are required" },
        { status: 400 }
      );
    }

    if (role === "ADMIN") {
      return NextResponse.json(
        { error: "Admin accounts cannot be created via public signup." },
        { status: 403 }
      );
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const base = firstName.toLowerCase().replace(/[^a-z0-9]/g, "") || "user";
    let username = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
    while (
      db.prepare("SELECT id FROM users WHERE username = ?").get(username)
    ) {
      username = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const id = newId("usr");
    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, firstName, lastName, username, email, passwordHash, role, phone, rating, authProvider, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 4.8, 'local', ?)
    `).run(id, firstName, lastName, username, email, passwordHash, role, phone, now);

    const userRow = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    const user = rowToUser(userRow)!;

    const token = await signToken({
      id: user.id,
      role: user.role,
      email: user.email,
    });

    emitLiveEvent({
      event: "user_registered",
      title: "New Ecosystem Member",
      message: `${user.name} joined as ${user.role}.`,
      targetRole: "ADMIN",
    });

    return NextResponse.json({ user, token }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 400 }
    );
  }
}
