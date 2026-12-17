import type { Metadata } from "next";
import { findDepartment, DEFAULT_DEPARTMENTS } from "@/lib/departments";
import { buildDynamicOgUrl } from "@/lib/og-banner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string }>;
}): Promise<Metadata> {
  const { dept } = await params;
  const matched = findDepartment(DEFAULT_DEPARTMENTS, dept);
  const short = (
    matched?.id.toLowerCase() === dept.toLowerCase() ? matched.shortName : dept
  ).toUpperCase();
  const fullName =
    matched?.id.toLowerCase() === dept.toLowerCase()
      ? matched.name
      : `${short} Department`;

  const title = `${short} Exam Routine | DIU Sync`;
  const description = `Check the latest Daffodil International University (DIU) ${fullName} (${short}) midterm and final exam routine, dates, rooms, and seat plans on DIUSync.`;
  const canonicalUrl = `https://www.diusync.com/exams/${encodeURIComponent(dept.toLowerCase())}`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "exams-dept",
    title: `${short} — ${fullName}`,
    highlight: "Exam Routine.",
    description,
    badge: `${short} EXAM SCHEDULE`,
    path: `/exams/${dept.toLowerCase()}`,
  });

  return {
    title,
    description,
    keywords: [
      `${short} exam routine`,
      `DIU ${short} midterm routine`,
      `DIU ${short} final exam routine`,
      `${fullName} exam schedule DIU`,
      "DIU Exam Routine",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "DIU Sync",
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${short} Exam Routine - DIU Sync`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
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
