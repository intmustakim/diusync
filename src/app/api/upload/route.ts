import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const maxDuration = 30;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: CORS_HEADERS,
  });
}

export async function POST(request: NextRequest) {
  try {
    const origin =
      request.headers.get("origin") ||
      request.nextUrl.origin ||
      "https://diusync.com";

    const formData = await request.formData();
    const file = formData.get("image") || formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { success: false, error: { message: "No image file provided" } },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const fileBlob = file as File;

    // Reject files larger than Vercel's serverless function payload limit (4.5MB)
    if (fileBlob.size > 4.5 * 1024 * 1024) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "File size exceeds 4.5MB limit. Please choose a smaller image." },
        },
        { status: 413, headers: CORS_HEADERS }
      );
    }

    const arrayBuffer = await fileBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Data = buffer.toString("base64");
    const mimeType = fileBlob.type || "image/jpeg";

    // 1. Try ImgBB if environment variable is set
    const apiKey = process.env.IMGBB_API_KEY || process.env.NEXT_PUBLIC_IMGBB_API_KEY;

    if (apiKey) {
      try {
        const uploadData = new FormData();
        uploadData.append("image", base64Data);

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
          return NextResponse.json(
            {
              success: true,
              data: {
                url: data.data.url,
              },
            },
            { headers: CORS_HEADERS }
          );
        }
      } catch (imgbbErr) {
        console.warn("ImgBB upload attempt failed, falling back to database storage:", imgbbErr);
      }
    }

    // 2. Reliable Fallback: Save directly to Firebase Database
    if (adminDb) {
      const imageId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      await adminDb.ref(`community/images/${imageId}`).set({
        contentType: mimeType,
        data: base64Data,
        name: fileBlob.name || "image.png",
        size: buffer.length,
        createdAt: Date.now(),
      });

      const fullImageUrl = `${origin}/api/community-image?id=${imageId}`;

      return NextResponse.json(
        {
          success: true,
          data: {
            url: fullImageUrl,
            relativeUrl: `/api/community-image?id=${imageId}`,
          },
        },
        { headers: CORS_HEADERS }
      );
    }

    // 3. Fallback to inline Data URL if database is unavailable
    const inlineDataUrl = `data:${mimeType};base64,${base64Data}`;
    return NextResponse.json(
      {
        success: true,
        data: {
          url: inlineDataUrl,
        },
      },
      { headers: CORS_HEADERS }
    );
  } catch (error: any) {
    console.error("Image upload API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { message: error?.message || "Failed to process image upload" },
      },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
