import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { verifyTotpCode } from "@/lib/totp";
import {
  sendLoginAlertEmail,
  getClientIpFromRequest,
  resolveLocation,
} from "@/lib/email";

export async function POST(request: Request) {
  try {
    const { email, code } = await request.json();

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email and Google Authenticator code are required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanCode = String(code).trim().replace(/\s+/g, "");

    if (!adminAuth || !adminDb) {
      return NextResponse.json(
        { error: "Firebase Admin is not initialized." },
        { status: 500 }
      );
    }

    let userRecord;
    try {
      userRecord = await adminAuth.getUserByEmail(cleanEmail);
    } catch {
      return NextResponse.json(
        { error: "No administrator found with this email." },
        { status: 404 }
      );
    }

    const uid = userRecord.uid;

    // Check TOTP secret
    const securitySnap = await adminDb.ref(`admin_security/${uid}`).once("value");
    const securityData = securitySnap.val() || {};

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
    const customToken = await adminAuth.createCustomToken(uid, {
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
