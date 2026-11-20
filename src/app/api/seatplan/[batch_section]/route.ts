import { NextRequest, NextResponse } from "next/server";
import { getSweSeatplan, getSweSubjects } from "@/lib/swe-exam-service";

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

    // 1. Special Sub-route Passthrough: /api/seatplan/subjects
    if (batch_section.toLowerCase() === "subjects") {
      const data = await getSweSubjects();
      return NextResponse.json(data, {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      });
    }

    // 2. Special Sub-route Passthrough: /api/seatplan/grid
    if (batch_section.toLowerCase() === "grid") {
      return NextResponse.json([], {
        status: 200,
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

    // If batch-only query (e.g. "48" or "48_ALL"), default to section A
    const matchBatchOnly = normalizedSection.match(/^(\d+)(?:_ALL)?$/);
    if (matchBatchOnly) {
      normalizedSection = `${matchBatchOnly[1]}_A`;
    }

    // 4. Fetch through stealth seatplan service
    const data = await getSweSeatplan(normalizedSection);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error: any) {
    console.error("Seatplan proxy error:", error);
    return NextResponse.json(
      { error: "Failed to fetch seat plan", details: error?.message },
      { status: 500 }
    );
  }
}
