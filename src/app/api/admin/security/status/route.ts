import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.slice(7);
    if (!adminAuth || !adminDb) {
      return NextResponse.json({ error: "Firebase Admin not initialized" }, { status: 500 });
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const adminSnap = await adminDb.ref(`admins/${decoded.uid}`).once("value");
    if (!adminSnap.exists() || adminSnap.val() === false) {
      return NextResponse.json({ error: "Forbidden: Not an admin" }, { status: 403 });
    }

    const securitySnap = await adminDb.ref(`admin_security/${decoded.uid}`).once("value");
    const securityData = securitySnap.val() || {};

    return NextResponse.json({
      success: true,
      uid: decoded.uid,
      email: decoded.email,
      twoStepEmailEnabled: securityData.twoStepEmailEnabled !== false, // default true
      totpEnabled: !!securityData.totpEnabled,
    });
  } catch (error: any) {
    console.error("Error in /api/admin/security/status:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch security status" }, { status: 500 });
  }
}
