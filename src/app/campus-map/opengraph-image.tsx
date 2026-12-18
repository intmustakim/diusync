import { createOgBannerResponse, resolveDynamicOgConfig } from "@/lib/og-banner";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "DIU Smart City Room Decoder & Campus Map";

export default function Image() {
  return createOgBannerResponse(
    resolveDynamicOgConfig({
      page: "campus-map",
      title: "DSC Room &",
      highlight: "Campus Map.",
      description:
        "Decode any DIU Smart City room code (KT, AB1–AB4, G1, LAB) and find building floors & campus facilities.",
      badge: "DSC ASHULIA GUIDE",
      path: "/campus-map",
      accent: "#0ea5e9",
    })
  );
}
