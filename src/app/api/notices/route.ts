import { NextRequest, NextResponse } from "next/server";
import { checkApiSecurity } from "@/lib/api-security";

export async function GET(req: NextRequest) {
  const isSecure = await checkApiSecurity("DIU Notices List");
  if (!isSecure) {
    return NextResponse.json({ error: "Forbidden: Invalid origin." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = searchParams.get("page") || "1";
  const per_page = searchParams.get("per_page") || "15";
  const department_id = searchParams.get("department_id");

  try {
    let url = `https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice?per_page=${per_page}&page=${page}`;
    if (department_id) {
      url += `&department_id=${department_id}`;
    }
    const res = await fetch(url, {
      next: { revalidate: 300 }, // Cache for 5 minutes
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "application/json, text/plain, */*"
      }
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("DIU Notices error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
