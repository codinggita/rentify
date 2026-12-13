import { NextRequest, NextResponse } from "next/server";
import { getDb, rowToUser } from "@/lib/server/db";
import { signToken, verifyPassword } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body.username || "").toLowerCase().trim();
    const password = String(body.password || "");
    const role = body.role ? String(body.role).toUpperCase().trim() : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare("SELECT * FROM users WHERE username = ? OR email = ?")
      .get(username, username);

    if (!row) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, String(row.passwordHash || ""));
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    const user = rowToUser(row)!;
    if (role && user.role.toUpperCase() !== role) {
      return NextResponse.json(
        { error: `Account found, but you are registered as ${user.role}.` },
        { status: 403 }
      );
    }

    const token = await signToken({
      id: user.id,
      role: user.role,
      email: user.email,
    });

    return NextResponse.json({ user, token });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 400 }
    );
  }
}
