import { createOgBannerResponse, resolveDynamicOgConfig } from "@/lib/og-banner";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "DIU Sync Contributors — Student & Faculty Community";

export default function Image() {
  return createOgBannerResponse(
    resolveDynamicOgConfig({
      page: "contributors",
      title: "DIU Sync",
      highlight: "Contributors.",
      description:
        "Meet the students, CRs, and faculty contributors keeping DIUSync routines, notes, and question papers up to date.",
      badge: "COMMUNITY",
      path: "/contributors",
      accent: "#16a34a",
    })
  );
}
