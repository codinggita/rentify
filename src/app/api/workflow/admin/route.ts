import { NextRequest, NextResponse } from "next/server";
import { getDb, rowToWorkflow } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user || (user.role !== "ADMIN" && user.role !== "INSPECTOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM workflow_requests ORDER BY createdAt DESC")
    .all();
  return NextResponse.json(rows.map(rowToWorkflow));
}
