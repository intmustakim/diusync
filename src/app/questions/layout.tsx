import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Question Bank & Handnotes | DIU Sync",
  description: "Browse DIU question papers, midterm questions, final exam questions, and lecture hand notes.",
  alternates: {
    canonical: "https://diusync.com/handnotes",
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

