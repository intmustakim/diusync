import { NextResponse } from "next/server";

// Cache this endpoint for 1 hour (3600 seconds) on Vercel Edge Network
export const revalidate = 3600; 

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const perPage = searchParams.get("per_page") || "15";
    const page = searchParams.get("page") || "1";

    const departmentId = searchParams.get("department_id");

    const url = `https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice?per_page=${perPage}&page=${page}${
      departmentId ? `&department_id=${departmentId}` : ""
    }`;
    const res = await fetch(url, {
      // Allow fetching to be cached 
      next: { revalidate: 3600 }
    });

    if (!res.ok) {
      throw new Error(`DIU API responded with status: ${res.status}`);
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("DIU Notice Error:", error);
    return NextResponse.json({ error: "Failed to fetch notices" }, { status: 500 });
  }
}
