import { NextRequest, NextResponse } from "next/server";
import { checkApiSecurity } from "@/lib/api-security";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const isSecure = await checkApiSecurity("DIU Notice Single");
  if (!isSecure) {
    return NextResponse.json({ error: "Forbidden: Invalid origin." }, { status: 403 });
  }

  const { slug } = await params;

  try {
    const url = `https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice/${slug}`;
    const res = await fetch(url, {
      next: { revalidate: 3600 }, // Cache for 1 hour
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("DIU Notice Single error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
