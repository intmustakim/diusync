import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Faculty Directory - Daffodil International University | DIUSync",
  description: "Search for faculty members, teachers, and their designations at Daffodil International University.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
