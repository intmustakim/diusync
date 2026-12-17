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

  const title = `${short} Class Routine | DIU Sync`;
  const description = `View the latest Daffodil International University (DIU) ${fullName} (${short}) class routine, batch schedules, teacher initials, and empty rooms on DIUSync.`;
  const canonicalUrl = `https://www.diusync.com/routine/${encodeURIComponent(dept.toLowerCase())}`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "routine-dept",
    title: `${short} — ${fullName}`,
    highlight: "Class Routine.",
    description,
    badge: `${short} DEPARTMENT`,
    path: `/routine/${dept.toLowerCase()}`,
  });

  return {
    title,
    description,
    keywords: [
      `${short} routine`,
      `DIU ${short} class routine`,
      `${fullName} routine DIU`,
      `Daffodil International University ${short} schedule`,
      "DIU Class Routine",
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
          alt: `${short} Class Routine - DIU Sync`,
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

export default function DepartmentRoutineLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
