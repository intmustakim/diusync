import { headers } from "next/headers";
import { getDatabase } from "firebase-admin/database";
import { customInitApp } from "./firebase-admin";

// Initialize Firebase Admin if not already
customInitApp();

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

  // Since we don't know the exact production domain yet, we allow requests
  // that have an origin or referer containing the expected patterns, or allow same-origin.
  // For Vercel, relative API calls from the frontend will have the origin/referer of the site.
  if (origin) {
    if (allowedOrigins.includes(origin) || origin.includes("vercel.app") || origin.includes("diu-routine")) {
      isAllowed = true;
    }
  } else if (referer) {
    if (referer.includes("localhost") || referer.includes("vercel.app") || referer.includes("diu-routine")) {
      isAllowed = true;
    }
  } else {
    // Some strict environments don't send origin. 
    // We can block it, but for Next.js same-origin, it might not be sent.
    // Usually, modern browsers always send origin for POST/fetch.
    // Let's block if no origin and no referer.
  }

  // Temporary loose check: If you have a specific domain, add it here.
  // For now, if it's not strictly denied, we allow but we log the hit if it's suspicious.
  
  if (!isAllowed) {
    // Log the unauthorized hit
    try {
      const db = getDatabase();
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

      await db.ref("admin/api_hits").push(hitData);
    } catch (error) {
      console.error("Failed to log unauthorized API hit:", error);
    }
    return false;
  }

  return true;
}
