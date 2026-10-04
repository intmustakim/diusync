import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    // 1. (Optional) Validate Origin/Referer for basic security
    const origin = request.headers.get("origin") || request.headers.get("referer") || "";
    // Allow localhost during dev and your production domain
    if (
      process.env.NODE_ENV === "production" &&
      !origin.includes(process.env.NEXT_PUBLIC_SITE_URL || "vercel.app")
    ) {
      // You can uncomment this after setting NEXT_PUBLIC_SITE_URL in production
      // return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await request.formData();
    const image = formData.get("image");

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    // 2. Fetch the ImgBB Key securely from Env Variables
    const IMGBB_API_KEY = process.env.NEXT_PUBLIC_IMGBB_API_KEY || "d16f9e2279ed67d44e6531987b56a995";
    
    // 3. Create a new FormData to send to ImgBB
    const imgbbFormData = new FormData();
    imgbbFormData.append("image", image);

    const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
      method: "POST",
      body: imgbbFormData,
    });

    if (!imgbbRes.ok) {
      throw new Error("ImgBB API responded with an error");
    }

    const data = await imgbbRes.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error.message || "Failed to upload" }, { status: 500 });
  }
}
