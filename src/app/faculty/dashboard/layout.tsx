import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Faculty Dashboard",
  description: "Personalized dashboard for Daffodil International University (DIU) faculty to manage routines and counseling hours.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function FacultyDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
