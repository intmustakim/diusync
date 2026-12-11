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

  const title = `${short} Class Routine | DIU Sync`;
  const description = `View the latest Daffodil International University (DIU) ${fullName} (${short}) class routine, batch schedules, teacher initials, and empty rooms on DIUSync.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://diusync.com/routine/${encodeURIComponent(dept.toLowerCase())}`,
    },
    openGraph: {
      title,
      description,
      url: `https://diusync.com/routine/${encodeURIComponent(dept.toLowerCase())}`,
      type: "website",
    },
  };
}

export default function DepartmentRoutineLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
