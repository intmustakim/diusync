import { createOgBannerResponse, OG_PAGE_CONFIGS } from "@/lib/og-banner";

export const runtime = "nodejs";
export const alt = "DIU Sync Contributors and Hall of Fame";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return createOgBannerResponse(OG_PAGE_CONFIGS["contributor"]);
}