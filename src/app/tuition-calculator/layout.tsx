import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DIU Tuition Fee & Waiver Calculator | DIU Sync",
  description:
    "Calculate your Daffodil International University (DIU) semester tuition fees, per-credit cost by department, merit/SGPA waiver savings (10%–100%), retake fees, and installment schedule.",
  keywords: [
    "DIU Tuition Fee Calculator",
    "DIU Waiver Calculator",
    "DIU Per Credit Fee",
    "Daffodil International University Tuition Fee",
    "DIU SWE CSE BBA Tuition Fee",
    "DIU Semester Fee Installment",
  ],
  alternates: {
    canonical: "https://www.diusync.com/tuition-calculator",
  },
  openGraph: {
    title: "DIU Tuition Fee & Waiver Calculator | DIU Sync",
    description:
      "Calculate DIU per-credit tuition fees, waiver discounts, retake costs, and semester installment splits.",
    url: "https://www.diusync.com/tuition-calculator",
    siteName: "DIU Sync",
    type: "website",
    images: [
      {
        url: "https://www.diusync.com/tuition-calculator/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Tuition Fee & Waiver Calculator - DIU Sync",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DIU Tuition Fee & Waiver Calculator | DIU Sync",
    description:
      "Calculate DIU per-credit tuition fees, waiver discounts, retake costs, and semester installment splits.",
    images: ["https://www.diusync.com/tuition-calculator/opengraph-image"],
  },
};

export default function TuitionCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "DIU Tuition Fee & Waiver Calculator",
        applicationCategory: "EducationalApplication",
        operatingSystem: "Any",
        url: "https://www.diusync.com/tuition-calculator",
        description:
          "Interactive tuition fee, waiver, retake, and installment calculator for Daffodil International University students.",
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
            name: "Tuition Calculator",
            item: "https://www.diusync.com/tuition-calculator",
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
