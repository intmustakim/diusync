import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "All Batches & Sections Routine - DIUSync",
  description: "Browse class routines for all batches and sections across Daffodil International University.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
