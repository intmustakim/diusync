import { NextRequest, NextResponse } from "next/server";

const BASE_API = "https://swe-exams-v1.vercel.app";

export const dynamic = "force-dynamic";
export const revalidate = 60;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const targetUrl = new URL(`${BASE_API}/api/seatplan`);
    searchParams.forEach((val, key) => targetUrl.searchParams.set(key, val));

    const upstreamRes = await fetch(targetUrl.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": "DIUSync-Proxy/1.0",
      },
      next: { revalidate: 60 },
    });

    if (!upstreamRes.ok) {
      const errorText = await upstreamRes.text();
      let errorJson;
      try {
        errorJson = JSON.parse(errorText);
      } catch {
        errorJson = { error: errorText || "Failed to fetch from base seat plan API" };
      }
      return NextResponse.json(errorJson, { status: upstreamRes.status });
    }

    const data = await upstreamRes.json();
    return NextResponse.json(data, {
      status: upstreamRes.status,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error: any) {
    console.error("Seatplan base proxy error:", error);
    return NextResponse.json(
      { error: "Internal Server Error in Seatplan Proxy", details: error?.message },
      { status: 500 }
    );
  }
}
