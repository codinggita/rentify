import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/db";

export async function GET() {
  try {
    const db = getDb();
    const users = db.prepare("SELECT COUNT(*) as cnt FROM users").get();
    return NextResponse.json({
      status: "ok",
      engine: "nextjs-sqlite",
      dbState: "connected",
      users: Number(users?.cnt || 0),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        message: err instanceof Error ? err.message : "DB error",
      },
      { status: 500 }
    );
  }
}
