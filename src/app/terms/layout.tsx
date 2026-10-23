import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Read the Terms of Service for DIUSync. Understand the user guidelines, academic routine disclaimers, fair use principles, and advertising policies.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Terms of Service | DIU Sync",
    description: "Read the Terms of Service for DIUSync, the student-led academic routine and scheduling utility.",
    url: "https://diusync.com/terms",
  },
};

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
