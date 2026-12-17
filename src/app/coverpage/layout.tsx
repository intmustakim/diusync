import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.diusync.com"),
  title: {
    default: "DIU Cover Page Studio - Assignment & Lab Report Generator | DIU Sync",
    template: "%s | DIU Sync",
  },
  description:
    "Generate 100% authentic, official Daffodil International University (DIU) cover pages for theory assignments, lab reports, projects, and term papers. Features interactive live preview, instant PDF download, Word (.docx) export, and multi-PDF assignment merger.",
  keywords: [
    "DIU Cover Page",
    "DIU Assignment Cover Page",
    "DIU Lab Report Cover Page",
    "DIU Project Cover Page",
    "Daffodil International University Cover Page Generator",
    "DIU Word Cover Page",
    "DIU PDF Cover Page",
    "DIU Theory Assignment Report",
    "DIU Cover Page Format",
    "DIU Student Portal",
    "DIU Coverpage Maker",
    "Daffodil Cover Page Download",
    "DIUSync Coverpage",
    "DIU Assignment Template",
    "DIU Rubric Marking Table",
    "DIU Assignment PDF Merger",
  ],
  authors: [{ name: "Mustakim Nur Salin", url: "https://www.diusync.com" }],
  creator: "DIU Sync",
  publisher: "DIU Sync",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/coverpage",
  },
  openGraph: {
    title: "DIU Cover Page Studio - Official Assignment & Lab Report Generator",
    description:
      "Create standard, ready-to-print DIU assignment & lab report cover pages with real faculty & course data, 1-click PDF download, Word (DOCX) export, and PDF merger.",
    type: "website",
    url: "https://www.diusync.com/coverpage",
    siteName: "DIU Sync",
    locale: "en_US",
    images: [
      {
        url: "/coverpage-og.png",
        width: 1200,
        height: 630,
        alt: "DIU Cover Page Studio - Official Assignment & Lab Report Generator",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DIU Cover Page Studio - Assignment & Lab Report Generator",
    description:
      "Generate official DIU assignment and lab report cover pages in seconds with 1-click PDF, Word, and Print export.",
    images: ["/coverpage-og.png"],
    creator: "@diusync",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": "https://www.diusync.com/coverpage/#webapp",
      name: "DIU Cover Page Studio",
      url: "https://www.diusync.com/coverpage",
      applicationCategory: "EducationalApplication",
      operatingSystem: "All",
      browserRequirements: "Requires JavaScript. Requires HTML5.",
      description:
        "Generate official Daffodil International University (DIU) assignment, lab report, and project cover pages with real-time faculty & course data, instant PDF download, and Word export.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "BDT",
      },
      creator: {
        "@type": "Organization",
        name: "DIU Sync",
        url: "https://www.diusync.com",
        logo: "https://www.diusync.com/icon.png",
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://www.diusync.com/coverpage/#breadcrumb",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://www.diusync.com",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Cover Page Studio",
          item: "https://www.diusync.com/coverpage",
        },
      ],
    },
  ],
};

export default function CoverPageLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
