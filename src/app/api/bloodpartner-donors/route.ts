import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface RawBloodPartnerDonor {
  id?: string | number;
  name?: string;
  bloodGroup?: string;
  area?: string;
  district?: string;
  availability?: string;
  isMemberVerified?: boolean;
  totalDonations?: number;
  lastActive?: string;
  university?: string;
}

interface BloodPartnerApiResponse {
  success?: boolean;
  donors?: RawBloodPartnerDonor[];
  page?: number;
  limit?: number;
  count?: number;
}

export interface NormalizedBloodPartnerDonor {
  id: string;
  name: string;
  bloodGroup: string;
  area: string;
  district: string;
  availability: string;
  isAvailable: boolean;
  isMemberVerified: boolean;
  totalDonations: number;
  lastActive: string;
  university: string;
}

const BLOODPARTNER_BASE = "https://bloodpartner.com/api/donors";
const PAGE_LIMIT = 100;
const MAX_PAGES = 5;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const onlyAvailable = searchParams.get("onlyAvailable") === "true" ? "true" : "false";
    const bloodGroup = searchParams.get("bloodGroup")?.trim() || "";

    const allDonors: NormalizedBloodPartnerDonor[] = [];
    const seenIds = new Set<string>();

    for (let page = 1; page <= MAX_PAGES; page++) {
      const upstream = new URL(BLOODPARTNER_BASE);
      upstream.searchParams.set("onlyAvailable", onlyAvailable);
      upstream.searchParams.set("limit", String(PAGE_LIMIT));
      upstream.searchParams.set("page", String(page));
      if (bloodGroup) {
        upstream.searchParams.set("bloodGroup", bloodGroup);
      }

      const res = await fetch(upstream.toString(), {
        headers: {
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });

      if (!res.ok) {
        if (page === 1) {
          return NextResponse.json(
            {
              success: false,
              donors: [],
              count: 0,
              error: `BloodPartner upstream returned HTTP ${res.status}`,
            },
            { status: 502 },
          );
        }
        break;
      }

      const data = (await res.json()) as BloodPartnerApiResponse;
      const batch = Array.isArray(data?.donors) ? data.donors : [];

      for (const item of batch) {
        if (!item?.id || !item?.bloodGroup) continue;
        const idStr = `bp-${String(item.id)}`;
        if (seenIds.has(idStr)) continue;
        seenIds.add(idStr);

        const availabilityStr = String(item.availability ?? "").trim().toUpperCase();
        allDonors.push({
          id: idStr,
          name: String(item.name ?? "BloodPartner Donor").trim() || "BloodPartner Donor",
          bloodGroup: String(item.bloodGroup).trim().toUpperCase(),
          area: String(item.area ?? "").trim(),
          district: String(item.district ?? "").trim(),
          availability: availabilityStr || "UNKNOWN",
          isAvailable: availabilityStr === "AVAILABLE",
          isMemberVerified: Boolean(item.isMemberVerified),
          totalDonations: Number.isFinite(Number(item.totalDonations))
            ? Number(item.totalDonations)
            : 0,
          lastActive: String(item.lastActive ?? "")
            .trim()
            .replace(/\b1\s+(second|minute|hour|day|week|month|year)s\b/gi, "1 $1"),
          university: String(item.university ?? "").trim(),
        });
      }

      if (batch.length < PAGE_LIMIT) {
        break;
      }
    }

    return NextResponse.json(
      {
        success: true,
        donors: allDonors,
        count: allDonors.length,
        source: "bloodpartner.com",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=180",
        },
      },
    );
  } catch (error) {
    console.error("BloodPartner donors proxy error:", error);
    return NextResponse.json(
      {
        success: false,
        donors: [],
        count: 0,
        error: error instanceof Error ? error.message : "Failed to fetch BloodPartner donors",
      },
      { status: 500 },
    );
  }
}
