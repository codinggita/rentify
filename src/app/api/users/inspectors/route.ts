import { NextResponse } from "next/server";
import { getDb, rowToUser } from "@/lib/server/db";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM users WHERE role = 'INSPECTOR' ORDER BY firstName ASC")
    .all();
  return NextResponse.json(rows.map(rowToUser).filter(Boolean));
}
