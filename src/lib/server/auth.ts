import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { getDb, rowToUser } from "./db";
import { User } from "@/types/rentify";

const RAW_SECRET =
  process.env.JWT_SECRET || "rentify_local_dev_secret_change_in_prod";
const SECRET_KEY = new TextEncoder().encode(RAW_SECRET);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signToken(user: {
  id: string;
  role: string;
  email: string;
}): Promise<string> {
  return new SignJWT({ id: user.id, role: user.role, email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET_KEY);
}

export async function verifyToken(token: string): Promise<{
  id: string;
  role: string;
  email: string;
} | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    if (!payload.id) return null;
    return {
      id: String(payload.id),
      role: String(payload.role || "RENTER"),
      email: String(payload.email || ""),
    };
  } catch {
    return null;
  }
}

export async function getRequestUser(req: NextRequest): Promise<User | null> {
  const auth = req.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  const decoded = await verifyToken(token);
  if (!decoded) return null;

  const db = getDb();
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(decoded.id);
  return rowToUser(row);
}
