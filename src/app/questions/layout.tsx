import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Question Bank & Handnotes | DIU Sync",
  description: "Browse DIU question papers, midterm questions, final exam questions, and lecture hand notes.",
  alternates: {
    canonical: "https://www.diusync.com/handnotes",
  },
  openGraph: {
    title: "Question Bank & Handnotes | DIU Sync",
    description: "Browse DIU question papers, midterm questions, final exam questions, and lecture hand notes.",
    url: "https://www.diusync.com/questions",
    siteName: "DIU Sync",
    images: [
      {
        url: "https://www.diusync.com/questions/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Question Bank & Handnotes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Question Bank & Handnotes | DIU Sync",
    description: "Browse DIU past exam papers and lecture hand notes.",
    images: ["https://www.diusync.com/questions/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function QuestionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

