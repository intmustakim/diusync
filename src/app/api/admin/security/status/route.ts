import { NextResponse } from "next/server";
import { rtdbGet } from "@/lib/server-admin";
import { verifyAdminRequest } from "@/lib/server-auth";

export async function POST() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use GET with admin authorization." },
    { status: 405, headers: { Allow: "GET" } }
  );
}

export async function GET(request: Request) {
  const authCheck = await verifyAdminRequest(request);
  if (!authCheck.authorized) return authCheck.response;

  try {
    const uid = authCheck.admin.uid;
    const securityData = (await rtdbGet(`admin_security/${uid}`)) || {};

    return NextResponse.json({
      success: true,
      uid,
      email: authCheck.admin.email,
      twoStepEmailEnabled: securityData.twoStepEmailEnabled !== false,
      totpEnabled: !!securityData.totpEnabled,
    });
  } catch (error: any) {
    console.error("Error in /api/admin/security/status:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch security status" },
      { status: 500 }
    );
  }
}
