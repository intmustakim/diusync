import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("image") || formData.get("file");

    if (!file) {
      return NextResponse.json(
        { success: false, error: { message: "No image file provided" } },
        { status: 400 }
      );
    }

    const apiKey =
      process.env.IMGBB_API_KEY ||
      process.env.NEXT_PUBLIC_IMGBB_API_KEY ||
      "d16f9e2279ed67d44e6531987b56a995";

    const uploadData = new FormData();
    uploadData.append("image", file);

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
      method: "POST",
      body: uploadData,
    });

    const data = await res.json();

    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    console.error("Image upload API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { message: error?.message || "Failed to process image upload" },
      },
      { status: 500 }
    );
  }
}
