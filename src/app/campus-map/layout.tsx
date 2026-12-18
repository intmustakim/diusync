import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DIU Smart City (DSC) Room Decoder & Campus Map | DIU Sync",
  description:
    "Decode any Daffodil Smart City (DSC) classroom or exam room code (KT, AB1, AB2, AB3, AB4, G1, LAB) to find building, floor, and walking directions from DSC Main Gate.",
  keywords: [
    "DIU Campus Map",
    "DSC Room Finder",
    "KT-508 DIU",
    "AB4 DIU Smart City",
    "Daffodil Smart City Ashulia Map",
    "DIU Building Floor Finder",
  ],
  alternates: {
    canonical: "https://www.diusync.com/campus-map",
  },
  openGraph: {
    title: "DIU Smart City (DSC) Room Decoder & Campus Map | DIU Sync",
    description:
      "Instant room code decoder and building directory for Daffodil International University (DSC Ashulia).",
    url: "https://www.diusync.com/campus-map",
    siteName: "DIU Sync",
    type: "website",
    images: [
      {
        url: "https://www.diusync.com/campus-map/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Smart City Room Decoder & Campus Map - DIU Sync",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DIU Smart City (DSC) Room Decoder & Campus Map | DIU Sync",
    description:
      "Decode any DIU Smart City room code to find its building, floor, and walking directions.",
    images: ["https://www.diusync.com/campus-map/opengraph-image"],
  },
};

export default function CampusMapLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "DIU Smart City Room Decoder & Campus Map",
        applicationCategory: "EducationalApplication",
        operatingSystem: "Any",
        url: "https://www.diusync.com/campus-map",
        description:
          "Interactive room code decoder and campus building guide for Daffodil International University Smart City (Ashulia).",
        provider: {
          "@type": "Organization",
          name: "DIU Sync",
          url: "https://www.diusync.com",
        },
      },
      {
        "@type": "BreadcrumbList",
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
            name: "Campus Map & Room Decoder",
            item: "https://www.diusync.com/campus-map",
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
