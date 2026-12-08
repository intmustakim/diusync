import { createOgBannerResponse, OG_PAGE_CONFIGS } from "@/lib/og-banner";

export const runtime = "nodejs";
export const alt = "Report a Bug or Routine Issue - DIU Sync";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return createOgBannerResponse(OG_PAGE_CONFIGS["bug"]);
}