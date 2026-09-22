import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CGPA Calculator",
  description: "Accurately calculate your current semester GPA and cumulative CGPA based on the DIU grading system.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
