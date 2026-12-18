import { createOgBannerResponse, resolveDynamicOgConfig } from "@/lib/og-banner";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "DIU Final Marks Target & Retake Simulator";

export default function Image() {
  return createOgBannerResponse(
    resolveDynamicOgConfig({
      page: "grade-predictor",
      title: "Marks Target &",
      highlight: "Retake Simulator.",
      description:
        "Calculate exact Final Exam marks needed for A+/A and simulate how course retakes lift your DIU CGPA.",
      badge: "DIU GRADING TOOL",
      path: "/grade-predictor",
      accent: "#7c3aed",
    })
  );
}
