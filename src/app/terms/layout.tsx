import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | DIU Sync",
  description: "Please read these Terms carefully before using DIUSync. By accessing our routine search engine, question bank, or student utilities, you agree to comply with these terms.",
  keywords: [
    "DIUSync Terms", "DIU Sync Terms of Service", "DIUSync Usage Policy", "Daffodil University Portal Terms"
  ],
  alternates: {
    canonical: "https://www.diusync.com/terms",
  },
  openGraph: {
    title: "Terms of Service | DIU Sync",
    description: "Please read these Terms carefully before using DIUSync, the student-led academic routine and scheduling utility.",
    url: "https://www.diusync.com/terms",
    siteName: "DIU Sync",
    images: [
      {
        url: "https://www.diusync.com/terms/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Sync Terms of Service",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Terms of Service | DIU Sync",
    description: "Read the Terms of Service for DIUSync.",
    images: ["https://www.diusync.com/terms/opengraph-image"],
  },
};

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
