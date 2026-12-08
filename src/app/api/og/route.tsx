import { NextRequest } from "next/server";
import { createOgBannerResponse, resolveDynamicOgConfig } from "@/lib/og-banner";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const config = resolveDynamicOgConfig({
    page: searchParams.get("page"),
    title: searchParams.get("title"),
    highlight: searchParams.get("highlight"),
    description: searchParams.get("description"),
    badge: searchParams.get("badge"),
    path: searchParams.get("path"),
    accent: searchParams.get("accent"),
  });

  const response = createOgBannerResponse(config);
  response.headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
  );
  return response;
}
