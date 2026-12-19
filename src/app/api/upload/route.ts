import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, rateLimitHeaders } from "@/lib/rate-limit";
import { normalizeMediaUrl } from "@/lib/utils";

export const maxDuration = 30;

const DEFAULT_DB_URL = "https://diusyncs-default-rtdb.firebaseio.com";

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
  const rlHeaders = rateLimitHeaders(15, rateCheck.remaining, rateCheck.resetAt);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { success: false, error: { message: "Upload rate limit exceeded. Please wait a minute before uploading again." } },
      { status: 429, headers: { ...corsHeaders, ...rlHeaders } }
    );
  }

  try {
    const reqContentType = request.headers.get("content-type") || "";
    if (!reqContentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { success: false, error: { message: "Expected multipart/form-data image upload." } },
        { status: 400, headers: { ...corsHeaders, ...rlHeaders } }
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { success: false, error: { message: "Invalid multipart form data." } },
        { status: 400, headers: { ...corsHeaders, ...rlHeaders } }
      );
    }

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

    // 4. Resolve ImgBB API Key (server-side env only; never hardcode secrets)
    const apiKey = process.env.IMGBB_API_KEY || "";

    if (apiKey) {
      try {
        const uploadData = new FormData();
        const blob = new Blob([buffer], { type: mimeType });
        uploadData.append("image", blob, safeFilename);

        const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
          method: "POST",
          body: uploadData,
          signal: AbortSignal.timeout(12000),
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
          const cleanUrl = normalizeMediaUrl(rawUrl);
          return NextResponse.json(
            {
              success: true,
              data: {
                url: cleanUrl,
                display_url: cleanUrl,
                raw_url: rawUrl,
                thumb_url: data.data.thumb?.url ? normalizeMediaUrl(data.data.thumb.url) : cleanUrl,
                delete_url: data.data.delete_url,
              },
            },
            { headers: corsHeaders }
          );
        } else {
          console.warn("ImgBB upload failed, falling back to Firebase RTDB:", data?.error?.message || text);
        }
      } catch (imgbbErr) {
        console.warn("ImgBB request exception, falling back to Firebase RTDB:", imgbbErr);
      }
    }

    // 5. High-Reliability Fallback: Save directly to Firebase Database via REST API
    const imageId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const imagePayload = {
      contentType: mimeType,
      data: base64Data,
      name: safeFilename,
      size: buffer.length,
      createdAt: Date.now(),
    };

    try {
      const dbBase = (
        process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
        process.env.FIREBASE_DATABASE_URL ||
        DEFAULT_DB_URL
      ).replace(/\/$/, "");

      const restRes = await fetch(`${dbBase}/community/images/${imageId}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(imagePayload),
        signal: AbortSignal.timeout(8000),
      });

      if (restRes.ok) {
        const ext = (mimeType.split("/")[1] || "jpg").replace("jpeg", "jpg");
        const url = `/image/${imageId}.${ext}`;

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
    } catch (restErr) {
      console.warn("REST fallback image save failed:", restErr);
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
