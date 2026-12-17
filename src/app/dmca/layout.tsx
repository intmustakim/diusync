import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DMCA & Copyright Policy | DIU Sync",
  description: "DIUSync respects intellectual property rights and adheres to the Digital Millennium Copyright Act (DMCA). Learn how copyright claims and content takedowns are handled.",
  keywords: [
    "DIUSync DMCA", "DIU Sync Copyright", "DIUSync Copyright Policy", "DIU Content Removal"
  ],
  alternates: {
    canonical: "https://www.diusync.com/dmca",
  },
  openGraph: {
    title: "DMCA & Copyright Policy | DIU Sync",
    description: "Read the DMCA & Copyright Policy for DIUSync. Submit copyright notices and takedown requests directly.",
    url: "https://www.diusync.com/dmca",
    siteName: "DIU Sync",
    images: [
      {
        url: "https://www.diusync.com/dmca/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Sync DMCA & Copyright Policy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DMCA & Copyright Policy | DIU Sync",
    description: "Read the DMCA & Copyright Policy for DIUSync.",
    images: ["https://www.diusync.com/dmca/opengraph-image"],
  },
};

export default function DmcaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
