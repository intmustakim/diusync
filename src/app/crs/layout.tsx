import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Get CR Access & Verification | DIU Sync",
  description:
    "Apply for Class Representative (CR) verification on DIU Sync to manage class updates, post exam deadlines, and broadcast section announcements.",
  keywords: [
    "DIU CR Login",
    "DIU Sync CR Access",
    "Daffodil University Class Representative",
    "DIU CR Verification",
    "DIU CR Portal",
  ],
  alternates: {
    canonical: "https://www.diusync.com/crs",
  },
  openGraph: {
    title: "Get CR Access & Verification | DIU Sync",
    description:
      "Unlock section management, exam deadlines, and announcement tools for officially elected DIU Class Representatives.",
    url: "https://www.diusync.com/crs",
    siteName: "DIU Sync",
    images: [
      {
        url: "https://www.diusync.com/crs/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Get CR Access & Verification | DIU Sync",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Get CR Access & Verification | DIU Sync",
    description:
      "Unlock section management, exam deadlines, and announcement tools for DIU Class Representatives.",
    images: ["https://www.diusync.com/crs/opengraph-image"],
  },
};

export default function CrsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
