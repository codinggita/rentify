import { NextRequest, NextResponse } from "next/server";
import { getDb, newId, rowToMessage } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const receiverId = String(body.receiverId || "");
    const text = String(body.text || "").trim();

    if (!receiverId || !text) {
      return NextResponse.json(
        { error: "receiverId and text are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = newId("msg");
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO messages (id, senderId, receiverId, text, isRead, createdAt)
      VALUES (?, ?, ?, ?, 0, ?)
    `).run(id, user.id, receiverId, text, now);

    const created = rowToMessage(
      db.prepare("SELECT * FROM messages WHERE id = ?").get(id)!
    );
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send message" },
      { status: 500 }
    );
  }
}
