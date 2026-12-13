import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb, newId } from "@/lib/server/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").toLowerCase().trim();
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const db = getDb();
    const user = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (!user) {
      return NextResponse.json(
        { error: "User not found. Please register first." },
        { status: 404 }
      );
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const now = new Date().toISOString();

    db.prepare("DELETE FROM email_otps WHERE email = ?").run(email);
    db.prepare(`
      INSERT INTO email_otps (id, email, otp, expiresAt, verified, createdAt)
      VALUES (?, ?, ?, ?, 0, ?)
    `).run(newId("otp"), email, otp, expiresAt, now);

    console.log(`[Rentify Email OTP] ${email} -> ${otp}`);

    // Expose OTP hint when no external SMTP provider is configured
    const hasSmtp = Boolean(process.env.SMTP_HOST);
    return NextResponse.json({
      message: "OTP generated for your email",
      email,
      ...(!hasSmtp ? { devOtp: otp } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send OTP" },
      { status: 500 }
    );
  }
}
