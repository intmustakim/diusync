import { createOgBannerResponse, resolveDynamicOgConfig } from "@/lib/og-banner";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "DIU Sync Security & Data Protection";

export default function Image() {
  return createOgBannerResponse(
    resolveDynamicOgConfig({
      page: "security",
      title: "Platform",
      highlight: "Security.",
      description:
        "How DIUSync protects student verification, document uploads, privacy, and institutional data integrity.",
      badge: "TRUST & SECURITY",
      path: "/security",
      accent: "#0284c7",
    })
  );
}
