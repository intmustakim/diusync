import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Class Notes - DIUSync | DIU Routine",
  description: "Access and share class notes for Daffodil International University.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
