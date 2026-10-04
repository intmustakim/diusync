import { headers } from "next/headers";
import { adminDb } from "./firebase-admin";

export async function checkApiSecurity(apiName: string): Promise<boolean> {
  const headersList = await headers();
  const origin = headersList.get("origin");
  const referer = headersList.get("referer");

  // Allow localhost for development, and the vercel domain for production
  const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:3001",
    // Vercel project domains will be passed as origin/referer
  ];

  let isAllowed = false;

  const host = headersList.get("host") || headersList.get("x-forwarded-host") || "";
  const secFetchSite = headersList.get("sec-fetch-site");

  if (origin) {
    // If Origin is present, it MUST match our allowed list.
    if (allowedOrigins.includes(origin) || origin.includes("vercel.app") || origin.includes("diu-routine") || origin.includes("diusync.com")) {
      isAllowed = true;
    }
  } else if (referer) {
    // If no Origin, check Referer
    if (referer.includes("localhost") || referer.includes("vercel.app") || referer.includes("diu-routine") || referer.includes("diusync.com")) {
      isAllowed = true;
    }
  } else {
    // If neither Origin nor Referer is present
    if (secFetchSite === "same-origin" || secFetchSite === "same-site") {
      isAllowed = true;
    } else if (host.includes("localhost") || host.includes("vercel.app") || host.includes("diu-routine") || host.includes("diusync.com")) {
      // Fallback for SSR or direct navigation
      isAllowed = true;
    }
  }

  // Temporary loose check: If you have a specific domain, add it here.
  // For now, if it's not strictly denied, we allow but we log the hit if it's suspicious.
  
  if (!isAllowed) {
    // Log the unauthorized hit
    try {
      const ip = headersList.get("x-forwarded-for") || "unknown_ip";
      const userAgent = headersList.get("user-agent") || "unknown_ua";
      
      const hitData = {
        apiName,
        origin: origin || "none",
        referer: referer || "none",
        ip,
        userAgent,
        timestamp: Date.now(),
      };

      if (adminDb) {
        await adminDb.ref("admin/api_hits").push(hitData);
      }
    } catch (error) {
      console.error("Failed to log unauthorized API hit:", error);
    }
    return false;
  }

  return true;
}
