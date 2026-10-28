import { NextRequest, NextResponse } from "next/server";

const BASE_API = "https://swe-exams-v1.vercel.app";

// Dynamic API route with proxy caching
export const dynamic = "force-dynamic";
export const revalidate = 60;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ batch_section: string }> }
) {
  try {
    const { batch_section } = await params;

    if (!batch_section) {
      return NextResponse.json(
        { error: "Batch & Section parameter is required." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);

    // 1. Special Sub-route Passthrough: /api/seatplan/subjects
    if (batch_section.toLowerCase() === "subjects") {
      const upstreamRes = await fetch(`${BASE_API}/api/seatplan/subjects`, {
        headers: {
          Accept: "application/json",
          "User-Agent": "DIUSync-Proxy/1.0",
        },
        next: { revalidate: 300 },
      });
      const data = await upstreamRes.json();
      return NextResponse.json(data, {
        status: upstreamRes.status,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      });
    }

    // 2. Special Sub-route Passthrough: /api/seatplan/grid
    if (batch_section.toLowerCase() === "grid") {
      const gridUrl = new URL(`${BASE_API}/api/seatplan/grid`);
      searchParams.forEach((val, key) => gridUrl.searchParams.set(key, val));

      const upstreamRes = await fetch(gridUrl.toString(), {
        headers: {
          Accept: "application/json",
          "User-Agent": "DIUSync-Proxy/1.0",
        },
        next: { revalidate: 60 },
      });
      const data = await upstreamRes.json();
      return NextResponse.json(data, {
        status: upstreamRes.status,
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      });
    }

    // 3. Normalize batch_section (e.g. "48-K", "48K", "48_k" -> "48_K")
    let normalizedSection = decodeURIComponent(batch_section).trim().toUpperCase();
    normalizedSection = normalizedSection.replace(/-/g, "_").replace(/\s+/g, "_");
    
    // If format is like "48K", convert to "48_K"
    const matchNoUnderscore = normalizedSection.match(/^(\d+)([A-Z]+)$/);
    if (matchNoUnderscore) {
      normalizedSection = `${matchNoUnderscore[1]}_${matchNoUnderscore[2]}`;
    }

    // If batch-only query (e.g. "48" or "48_ALL"), default to section A for full schedule
    const matchBatchOnly = normalizedSection.match(/^(\d+)(?:_ALL)?$/);
    if (matchBatchOnly) {
      normalizedSection = `${matchBatchOnly[1]}_A`;
    }

    // 4. Construct Upstream Target URL
    const targetUrl = new URL(`${BASE_API}/api/seatplan`);
    targetUrl.searchParams.set("section", normalizedSection);

    // Forward any extra query parameters (e.g. extra, date, slot, type)
    searchParams.forEach((val, key) => {
      if (key !== "section") {
        targetUrl.searchParams.set(key, val);
      }
    });

    // 5. Fetch from Upstream Base API (Masking target)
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
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error: any) {
    console.error("Seatplan proxy error:", error);
    return NextResponse.json(
      { error: "Internal Server Error in Seatplan Proxy", details: error?.message },
      { status: 500 }
    );
  }
}
