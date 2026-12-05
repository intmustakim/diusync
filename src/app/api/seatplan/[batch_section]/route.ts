import { NextRequest, NextResponse } from "next/server";
import { getSweSeatplan, getSweSubjects, getSweExamMeta } from "@/lib/swe-exam-service";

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

    // 1b. Live exam term metadata: /api/seatplan/meta
    if (batch_section.toLowerCase() === "meta") {
      const meta = await getSweExamMeta();
      return NextResponse.json(meta, {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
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

    // 3. Normalize batch_section (e.g. "48-K", "48K", "48_k" -> "48_K", preserving "41_A (CS Major)")
    const decoded = decodeURIComponent(batch_section).trim();
    const majorMatch = decoded.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    let normalizedSection: string;

    if (majorMatch) {
      let base = majorMatch[1].trim().toUpperCase().replace(/-/g, "_").replace(/\s+/g, "_");
      const noUnder = base.match(/^(\d+)([A-Z]+)$/);
      if (noUnder) base = `${noUnder[1]}_${noUnder[2]}`;
      normalizedSection = `${base} (${majorMatch[2].trim()})`;
    } else {
      normalizedSection = decoded.toUpperCase().replace(/-/g, "_").replace(/\s+/g, "_");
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
