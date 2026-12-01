import { NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";

export async function requireUser(req: NextRequest) {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new Error("Sign in required.");
  return adminAuth().verifyIdToken(token);
}
export async function requireAdmin(req: NextRequest) {
  const decoded = await requireUser(req);
  if (decoded.admin !== true) throw new Error("Admin access required.");
  return decoded;
}
