import { NextRequest, NextResponse } from "next/server";
import { getDb, getPropertyById } from "@/lib/server/db";
import { getRequestUser } from "@/lib/server/auth";
import { emitLiveEvent } from "@/lib/server/events";

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  const db = getDb();

  let rows: Record<string, unknown>[];
  if (user?.role === "RENTER") {
    rows = db
      .prepare(
        "SELECT * FROM payments WHERE tenantId = ? ORDER BY dueDate DESC"
      )
      .all(user.id);
  } else if (user?.role === "OWNER") {
    rows = db
      .prepare(`
        SELECT pay.* FROM payments pay
        JOIN properties p ON pay.propertyId = p.id
        WHERE p.ownerId = ?
        ORDER BY pay.dueDate DESC
      `)
      .all(user.id);
  } else {
    rows = db.prepare("SELECT * FROM payments ORDER BY dueDate DESC").all();
  }

  const formatted = rows.map((r) => {
    const prop = getPropertyById(r.propertyId);
    return {
      id: String(r.id),
      leaseId: String(r.leaseId),
      month: String(r.monthLabel),
      propertyTitle: prop
        ? `${prop.title}, ${prop.city}`
        : "Verified Residence",
      amount: Number(r.amount),
      status: String(r.status) as "PAID" | "DUE",
      method: r.paymentMethod ? String(r.paymentMethod) : undefined,
      paidAt: r.paidAt ? String(r.paidAt) : undefined,
      txId: r.transactionId ? String(r.transactionId) : undefined,
    };
  });

  return NextResponse.json(formatted);
}

export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const paymentId = String(body.paymentId || "");
    const method = String(body.method || "UPI");

    if (!paymentId) {
      return NextResponse.json(
        { error: "paymentId is required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare("SELECT * FROM payments WHERE id = ?")
      .get(paymentId);
    if (!row) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const txId = `pay_RZP${Math.floor(100000 + Math.random() * 900000)}`;
    const paidAt = new Date().toISOString();
    const paymentMethod = `${method} · Rentify Escrow`;

    db.prepare(`
      UPDATE payments
      SET status = 'PAID', paymentMethod = ?, transactionId = ?, paidAt = ?
      WHERE id = ?
    `).run(paymentMethod, txId, paidAt, paymentId);

    emitLiveEvent({
      event: "rent_paid",
      title: "Rent Payment Recorded",
      message: `${String(row.monthLabel)} invoice (${paymentId}) paid via ${method}.`,
      targetRole: "OWNER",
    });

    const prop = getPropertyById(row.propertyId);
    return NextResponse.json({
      id: String(row.id),
      leaseId: String(row.leaseId),
      month: String(row.monthLabel),
      propertyTitle: prop
        ? `${prop.title}, ${prop.city}`
        : "Verified Residence",
      amount: Number(row.amount),
      status: "PAID",
      method: paymentMethod,
      paidAt,
      txId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment failed" },
      { status: 400 }
    );
  }
}
