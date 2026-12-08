import type { Metadata } from "next";
import { buildDynamicOgUrl } from "@/lib/og-banner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const unwrappedParams = await params;
  const slug = unwrappedParams.slug || [];
  const isGlobal = slug.length === 1;
  const deptParam = isGlobal ? null : slug[0]?.toUpperCase();
  const initialsParam = isGlobal ? slug[0]?.toUpperCase() : slug[1]?.toUpperCase();
  const actualInitials = initialsParam?.includes("-") ? initialsParam.split("-").pop()! : initialsParam || "Faculty";

  const title = deptParam
    ? `${actualInitials} (${deptParam}) Teacher Routine & Schedule | DIUSync`
    : `${actualInitials} Teacher Routine & Schedule | DIUSync`;
  const description = `View the live class routine, counseling hours, and weekly schedule for faculty ${actualInitials} ${deptParam ? `in ${deptParam}` : ""} at Daffodil International University.`;
  const canonicalUrl = `https://diusync.com/teacher/${slug.join("/")}`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "teacher-routine",
    title: deptParam ? `${actualInitials} (${deptParam}) Routine` : `${actualInitials} Teacher Routine`,
    highlight: actualInitials,
    description,
    badge: deptParam ? `${deptParam} TEACHER` : "FACULTY ROUTINE",
    path: `/teacher/${slug.join("/")}`,
  });

  return {
    title,
    description,
    keywords: [
      `${actualInitials} DIU`,
      `${actualInitials} teacher routine`,
      `DIU teacher ${actualInitials}`,
      deptParam ? `${deptParam} faculty ${actualInitials}` : "DIU faculty routine",
      "DIU Teacher Routine",
      "DIU Faculty Routine",
      "Daffodil International University Teacher",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "DIU Sync",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${actualInitials} Teacher Routine`,
        },
      ],
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
