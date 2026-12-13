import { NextRequest, NextResponse } from "next/server";
import { getDb, rowToUser } from "@/lib/server/db";
import { signToken } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").toLowerCase().trim();
    const otp = String(body.otp || "").trim();

    if (!email || !otp) {
      return NextResponse.json(
        { error: "Email and OTP are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date().toISOString();
    const otpRow = db
      .prepare(
        "SELECT * FROM email_otps WHERE email = ? AND otp = ? AND verified = 0 AND expiresAt > ?"
      )
      .get(email, otp, now);

    if (!otpRow) {
      return NextResponse.json(
        { error: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    db.prepare("UPDATE email_otps SET verified = 1 WHERE id = ?").run(
      String(otpRow.id)
    );

    const userRow = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email);
    const user = rowToUser(userRow);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const token = await signToken({
      id: user.id,
      role: user.role,
      email: user.email,
    });

    return NextResponse.json({ user, token });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "OTP verification failed" },
      { status: 500 }
    );
  }
}
