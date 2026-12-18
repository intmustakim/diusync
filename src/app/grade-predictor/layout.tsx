import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DIU Final Marks Target & Retake CGPA Simulator | DIU Sync",
  description:
    "Calculate exact Final Exam marks needed out of 40 for A+, A, A-, B+ at Daffodil International University (DIU), and simulate how retaking a course boosts your CGPA.",
  keywords: [
    "DIU Final Exam Marks Calculator",
    "DIU Grade Predictor",
    "DIU Retake CGPA Simulator",
    "DIU 100 Marks Breakdown",
    "DIU Grading Policy",
    "Daffodil University Grade Target",
  ],
  alternates: {
    canonical: "https://www.diusync.com/grade-predictor",
  },
  openGraph: {
    title: "DIU Final Marks Target & Retake CGPA Simulator | DIU Sync",
    description:
      "Find out exact Final Exam marks needed for your target DIU grade and simulate retake CGPA improvements.",
    url: "https://www.diusync.com/grade-predictor",
    siteName: "DIU Sync",
    type: "website",
    images: [
      {
        url: "https://www.diusync.com/grade-predictor/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Final Marks Target & Retake Simulator - DIU Sync",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DIU Final Marks Target & Retake CGPA Simulator | DIU Sync",
    description:
      "Find out exact Final Exam marks needed for your target DIU grade and simulate retake CGPA improvements.",
    images: ["https://www.diusync.com/grade-predictor/opengraph-image"],
  },
};

export default function GradePredictorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "DIU Final Marks Target & Retake Simulator",
        applicationCategory: "EducationalApplication",
        operatingSystem: "Any",
        url: "https://www.diusync.com/grade-predictor",
        description:
          "DIU 100-mark course grade predictor and retake CGPA improvement simulator.",
        provider: {
          "@type": "Organization",
          name: "DIU Sync",
          url: "https://www.diusync.com",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://www.diusync.com" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Grade Predictor",
            item: "https://www.diusync.com/grade-predictor",
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
