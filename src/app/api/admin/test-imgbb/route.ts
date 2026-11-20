import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    let keyToTest: string | undefined;

    try {
      const body = await request.json();
      if (body?.apiKey && typeof body.apiKey === "string" && body.apiKey.trim()) {
        keyToTest = body.apiKey.trim();
      }
    } catch {
      // Body might be empty
    }

    if (!keyToTest) {
      keyToTest = process.env.IMGBB_API_KEY || process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    }

    if (!keyToTest && adminDb) {
      try {
        const snap = await adminDb.ref("siteConfig/imgbbApiKey").once("value");
        const val = snap.val();
        if (typeof val === "string" && val.trim()) {
          keyToTest = val.trim();
        }
      } catch (err) {
        console.warn("Failed reading imgbbApiKey from adminDb:", err);
      }
    }

    if (!keyToTest) {
      return NextResponse.json({
        success: false,
        error: "No ImgBB API key found in request, environment, or database.",
      });
    }

    // 1x1 PNG pixel for validation
    const pixelBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
    const buffer = Buffer.from(pixelBase64, "base64");
    const form = new FormData();
    form.append("image", new Blob([buffer], { type: "image/png" }), "ping_test.png");

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${keyToTest}`, {
      method: "POST",
      body: form,
    });

    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }

    if (res.ok && data?.status === 200 && data.data?.url) {
      return NextResponse.json({
        success: true,
        message: "ImgBB API connection verified successfully! Image upload is active.",
        url: data.data.url,
        displayUrl: data.data.display_url,
        deleteUrl: data.data.delete_url,
      });
    }

    const errorMsg =
      data?.error?.message ||
      (res.status === 400
        ? "Invalid API key or bad request parameters."
        : res.status === 403
        ? "Access forbidden. Check your API key status on ImgBB."
        : `ImgBB returned HTTP error ${res.status}`);

    return NextResponse.json({
      success: false,
      error: errorMsg,
      code: data?.error?.code || res.status,
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error?.message || "Failed to contact ImgBB API service.",
    });
  }
}

