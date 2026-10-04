import { NextRequest, NextResponse } from "next/server";
import { checkApiSecurity } from "@/lib/api-security";

const IMGBB_API_KEY = process.env.NEXT_PUBLIC_IMGBB_API_KEY || "d16f9e2279ed67d44e6531987b56a995";

export async function POST(req: NextRequest) {
  const isSecure = await checkApiSecurity("ImgBB Upload");
  if (!isSecure) {
    return NextResponse.json({ error: "Forbidden: Invalid origin." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    // Re-pack the form data to send to ImgBB
    const body = new FormData();
    body.append("image", formData.get("image") as Blob);

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
      method: "POST",
      body,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
