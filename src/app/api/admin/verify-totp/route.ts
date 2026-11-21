import { NextResponse } from "next/server";
import {
  getAdminByEmail,
  rtdbGet,
  createFirebaseCustomToken,
} from "@/lib/server-admin";
import { verifyTotpCode } from "@/lib/totp";
import {
  sendLoginAlertEmail,
  getClientIpFromRequest,
  resolveLocation,
} from "@/lib/email";

export async function POST(request: Request) {
  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const { email, code } = body;

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email and Google Authenticator code are required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanCode = String(code).trim().replace(/\s+/g, "");

    const adminRecord = await getAdminByEmail(cleanEmail);
    if (!adminRecord) {
      return NextResponse.json(
        { error: "No administrator found with this email." },
        { status: 404 }
      );
    }

    const uid = adminRecord.uid;

    // Check TOTP secret
    const securityData = (await rtdbGet(`admin_security/${uid}`)) || {};

    if (!securityData.totpEnabled || !securityData.totpSecret) {
      return NextResponse.json(
        { error: "Google Authenticator is not configured for this account." },
        { status: 400 }
      );
    }

    const isValid = verifyTotpCode(securityData.totpSecret, cleanCode, 1);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Google Authenticator code. Please check your app and try again." },
        { status: 400 }
      );
    }

    // Success! Generate custom token
    const customToken = createFirebaseCustomToken(uid, {
      admin: true,
      authMethod: "google_authenticator",
    });

    // Send login alert email asynchronously
    const ip = getClientIpFromRequest(request);
    const userAgent = request.headers.get("user-agent") || "";
    void resolveLocation(request, ip)
      .then((loc) => {
        return sendLoginAlertEmail({
          to: cleanEmail,
          ip,
          userAgent,
          location: loc,
          authMethod: "Google Authenticator (App Code)",
        });
      })
      .catch((err) => {
        console.error("Failed to send login alert email:", err);
      });

    return NextResponse.json({
      success: true,
      message: "Authenticator code verified successfully.",
      customToken,
    });
  } catch (error: any) {
    console.error("Error in /api/admin/verify-totp:", error);
    return NextResponse.json(
      { error: error.message || "Failed to verify authenticator code." },
      { status: 500 }
    );
  }
}
