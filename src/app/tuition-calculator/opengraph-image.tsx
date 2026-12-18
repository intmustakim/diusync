import { createOgBannerResponse, resolveDynamicOgConfig } from "@/lib/og-banner";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "DIU Tuition Fee & Waiver Calculator";

export default function Image() {
  return createOgBannerResponse(
    resolveDynamicOgConfig({
      page: "tuition-calculator",
      title: "Tuition & Waiver",
      highlight: "Calculator.",
      description:
        "Estimate DIU semester tuition fees, per-credit rates, merit/SGPA waivers, and installment splits in seconds.",
      badge: "DIU FINANCE TOOL",
      path: "/tuition-calculator",
      accent: "#16a34a",
    })
  );
}
