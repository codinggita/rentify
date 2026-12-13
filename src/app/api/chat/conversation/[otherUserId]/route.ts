import { NextRequest, NextResponse } from "next/server";
import { getDb, rowToMessage } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ otherUserId: string }> }
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { otherUserId } = await context.params;
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT * FROM messages
      WHERE (senderId = ? AND receiverId = ?)
         OR (senderId = ? AND receiverId = ?)
      ORDER BY createdAt ASC
    `)
    .all(user.id, otherUserId, otherUserId, user.id);

  return NextResponse.json(rows.map(rowToMessage));
}
