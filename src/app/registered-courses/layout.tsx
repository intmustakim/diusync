import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Registered Courses",
  description: "View and manage your registered courses, academic progress, and class routines at DIU.",
};

export default function RegisteredCoursesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
