import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Class Batches",
  description: "Browse all class schedules and routines by batch and section at Daffodil International University (DIU).",
};

export default function BatchesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
