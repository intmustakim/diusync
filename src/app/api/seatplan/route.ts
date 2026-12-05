import { NextRequest, NextResponse } from "next/server";
import { getSweSeatplan, getSweSubjects, getSweExamMeta } from "@/lib/swe-exam-service";

export const dynamic = "force-dynamic";
export const revalidate = 60;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const section = searchParams.get("section");
    const type = searchParams.get("type");

    if (type === "subjects") {
      const subjects = await getSweSubjects();
      return NextResponse.json(subjects, {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      });
    }

    if (type === "meta") {
      const meta = await getSweExamMeta();
      return NextResponse.json(meta, {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      });
    }

    const data = await getSweSeatplan(section || "48_A");
    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error: any) {
    console.error("Seatplan base proxy error:", error);
    return NextResponse.json(
      { error: "Failed to fetch seat plan", details: error?.message },
      { status: 500 }
    );
  }
}
