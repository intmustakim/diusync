import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Faculty Login",
  description: "Secure login portal for Daffodil International University (DIU) faculty members. Access your academic dashboard, routine, and manage counseling hours.",
};

export default function FacultyLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
