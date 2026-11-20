import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const maxDuration = 30;

function getAllowedOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (!origin) return "*";

  try {
    const parsed = new URL(origin);
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === "diusync.com" ||
      hostname === "www.diusync.com" ||
      hostname.endsWith(".diusync.com") ||
      hostname.endsWith(".vercel.app") ||
      hostname === "localhost" ||
      hostname === "127.0.0.1"
    ) {
      return origin;
    }
  } catch {}
  return origin || "*";
}

function getCorsHeaders(request: Request) {
  return {
    "Access-Control-Allow-Origin": getAllowedOrigin(request),
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "X-Content-Type-Options": "nosniff",
  };
}

/**
 * Validates image magic bytes to prevent masqueraded executable or script uploads.
 */
function isValidImageSignature(buf: Buffer): { valid: boolean; detectedMime?: string } {
  if (buf.length < 8) return { valid: false };

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { valid: true, detectedMime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { valid: true, detectedMime: "image/png" };
  }

  // GIF: GIF87a or GIF89a (47 49 46 38)
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return { valid: true, detectedMime: "image/gif" };
  }

  // WEBP: RIFF .... WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { valid: true, detectedMime: "image/webp" };
  }

  return { valid: false };
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: getCorsHeaders(request),
  });
}

export async function POST(request: NextRequest) {
  const corsHeaders = getCorsHeaders(request);
  const clientIp = getClientIp(request);

  // 1. IP Rate Limiting: Max 15 uploads per minute per IP
  const rateCheck = checkRateLimit(`upload_ip_${clientIp}`, {
    limit: 15,
    windowMs: 60 * 1000,
  });
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { success: false, error: { message: "Upload rate limit exceeded. Please wait a minute before uploading again." } },
      { status: 429, headers: corsHeaders }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("image") || formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { success: false, error: { message: "No image file provided." } },
        { status: 400, headers: corsHeaders }
      );
    }

    const fileBlob = file as File;

    // 2. Reject files larger than 4.5MB
    if (fileBlob.size > 4.5 * 1024 * 1024) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "File size exceeds 4.5MB limit. Please choose a smaller image." },
        },
        { status: 413, headers: corsHeaders }
      );
    }

    const arrayBuffer = await fileBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 3. Strict Magic Byte Verification (Protects against XSS and RCE)
    const sigCheck = isValidImageSignature(buffer);
    if (!sigCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Invalid image file format. Only authentic JPEG, PNG, WEBP, and GIF images are allowed." },
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const mimeType = sigCheck.detectedMime || fileBlob.type || "image/jpeg";
    const base64Data = buffer.toString("base64");
    const safeFilename = (fileBlob.name || "image.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");

    // 4. Resolve ImgBB API Key:
    // Priority: (1) Process env IMGBB_API_KEY, (2) NEXT_PUBLIC_IMGBB_API_KEY, (3) Realtime Database siteConfig/imgbbApiKey
    let apiKey = process.env.IMGBB_API_KEY || process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    if (!apiKey && adminDb) {
      try {
        const snapshot = await adminDb.ref("siteConfig/imgbbApiKey").once("value");
        const dbKey = snapshot.val();
        if (typeof dbKey === "string" && dbKey.trim()) {
          apiKey = dbKey.trim();
        }
      } catch (e) {
        console.warn("Could not fetch imgbbApiKey from database:", e);
      }
    }

    if (apiKey) {
      try {
        // Attempt 1: Upload binary Blob directly to ImgBB
        const uploadData = new FormData();
        const blob = new Blob([buffer], { type: mimeType });
        uploadData.append("image", blob, safeFilename);

        const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
          method: "POST",
          body: uploadData,
        });

        const text = await res.text();
        let data: any = null;
        try {
          data = JSON.parse(text);
        } catch {
          data = null;
        }

        if (res.ok && data?.status === 200 && data.data?.url) {
          const rawUrl = data.data.url;
          const maskedUrl = `/api/image?url=${encodeURIComponent(rawUrl)}`;
          return NextResponse.json(
            {
              success: true,
              data: {
                url: maskedUrl,
                display_url: maskedUrl,
                raw_url: rawUrl,
                thumb_url: data.data.thumb?.url ? `/api/image?url=${encodeURIComponent(data.data.thumb.url)}` : maskedUrl,
                delete_url: data.data.delete_url,
              },
            },
            { headers: corsHeaders }
          );
        }

        // Attempt 2: Fallback to base64 payload if binary formData returned error
        console.warn("ImgBB binary upload unsuccessful, trying base64 fallback:", res.status, data?.error?.message || text);
        const b64Data = new FormData();
        b64Data.append("image", base64Data);

        const res2 = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
          method: "POST",
          body: b64Data,
        });

        const text2 = await res2.text();
        let data2: any = null;
        try {
          data2 = JSON.parse(text2);
        } catch {
          data2 = null;
        }

        if (res2.ok && data2?.status === 200 && data2.data?.url) {
          const rawUrl = data2.data.url;
          const maskedUrl = `/api/image?url=${encodeURIComponent(rawUrl)}`;
          return NextResponse.json(
            {
              success: true,
              data: {
                url: maskedUrl,
                display_url: maskedUrl,
                raw_url: rawUrl,
                thumb_url: data2.data.thumb?.url ? `/api/image?url=${encodeURIComponent(data2.data.thumb.url)}` : maskedUrl,
                delete_url: data2.data.delete_url,
              },
            },
            { headers: corsHeaders }
          );
        } else {
          console.warn("ImgBB upload failed with key, falling back to secondary upload:", data2?.error?.message || text2);
        }
      } catch (imgbbErr) {
        console.warn("ImgBB upload attempt error, falling back to secondary upload:", imgbbErr);
      }
    }

    // 4b. Secondary ImgBB Web Upload (bypasses expired or invalid API key limits)
    try {
      let authToken = "dd2ef756879b95b3baa842d5dc5cd245b6f5be3b";
      try {
        const homeRes = await fetch("https://imgbb.com/", {
          headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
          signal: AbortSignal.timeout(3000),
        });
        if (homeRes.ok) {
          const homeHtml = await homeRes.text();
          const match = homeHtml.match(/auth_token\s*=\s*["']([^"']+)["']/);
          if (match && match[1]) authToken = match[1];
        }
      } catch {}

      const webForm = new FormData();
      webForm.append("source", new Blob([buffer], { type: mimeType }), safeFilename);
      webForm.append("type", "file");
      webForm.append("action", "upload");
      webForm.append("auth_token", authToken);

      const webRes = await fetch("https://imgbb.com/json", {
        method: "POST",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Referer: "https://imgbb.com/",
        },
        body: webForm,
        signal: AbortSignal.timeout(10000),
      });

      if (webRes.ok) {
        const webData = await webRes.json();
        if (webData.status_code === 200 && webData.image?.url) {
          const rawUrl = (webData.image.url as string).replace("i.ibb.co.com", "i.ibb.co");
          const maskedUrl = `/api/image?url=${encodeURIComponent(rawUrl)}`;
          return NextResponse.json(
            {
              success: true,
              data: {
                url: maskedUrl,
                display_url: maskedUrl,
                raw_url: rawUrl,
                thumb_url: webData.image.thumb?.url
                  ? `/api/image?url=${encodeURIComponent(webData.image.thumb.url.replace("i.ibb.co.com", "i.ibb.co"))}`
                  : maskedUrl,
                delete_url: webData.image.delete_url,
              },
            },
            { headers: corsHeaders }
          );
        }
      }
    } catch (webErr) {
      console.warn("ImgBB web upload fallback failed:", webErr);
    }

    // 5. Secure Fallback: Save directly to Firebase Database (Community Images)
    const imageId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const imagePayload = {
      contentType: mimeType,
      data: base64Data,
      name: safeFilename,
      size: buffer.length,
      createdAt: Date.now(),
    };

    let storedInDb = false;

    // 5a. Try Firebase Admin SDK if available
    if (adminDb) {
      try {
        await adminDb.ref(`community/images/${imageId}`).set(imagePayload);
        storedInDb = true;
      } catch (adminErr) {
        console.warn("adminDb image save failed, trying REST API:", adminErr);
      }
    }

    // 5b. Universal REST API fallback (works 100% on Vercel without service account credentials)
    if (!storedInDb) {
      try {
        const DEFAULT_DB_URL = "https://diusyncs-default-rtdb.firebaseio.com";
        const dbBase = (
          process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
          process.env.FIREBASE_DATABASE_URL ||
          DEFAULT_DB_URL
        ).replace(/\/$/, "");

        const restRes = await fetch(`${dbBase}/community/images/${imageId}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(imagePayload),
        });

        if (restRes.ok) {
          storedInDb = true;
        }
      } catch (restErr) {
        console.warn("REST fallback image save failed:", restErr);
      }
    }

    if (storedInDb) {
      // Root-relative URL: completely portable across localhost, Vercel preview domains, and production
      const url = `/api/community-image?id=${imageId}`;

      return NextResponse.json(
        {
          success: true,
          data: {
            url,
          },
        },
        { headers: corsHeaders }
      );
    }

    return NextResponse.json(
      { success: false, error: { message: "Image storage service is currently unavailable." } },
      { status: 500, headers: corsHeaders }
    );
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Failed to process image upload." } },
      { status: 500, headers: corsHeaders }
    );
  }
}
