import type { Metadata } from "next";
import { findDepartment, DEFAULT_DEPARTMENTS } from "@/lib/departments";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string }>;
}): Promise<Metadata> {
  const { dept } = await params;
  const matched = findDepartment(DEFAULT_DEPARTMENTS, dept);
  const short = (matched?.id.toLowerCase() === dept.toLowerCase() ? matched.shortName : dept).toUpperCase();
  const fullName =
    matched?.id.toLowerCase() === dept.toLowerCase()
      ? matched.name
      : `${short} Department`;

  const title = `${short} Exam Routine | DIU Sync`;
  const description = `Check the latest Daffodil International University (DIU) ${fullName} (${short}) midterm and final exam routine, dates, rooms, and schedules on DIUSync.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://diusync.com/exams/${encodeURIComponent(dept.toLowerCase())}`,
    },
    openGraph: {
      title,
      description,
      url: `https://diusync.com/exams/${encodeURIComponent(dept.toLowerCase())}`,
      type: "website",
    },
  };
}

export default function DepartmentExamsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
