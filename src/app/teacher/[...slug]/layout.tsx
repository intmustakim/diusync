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
  const canonicalUrl = `https://www.diusync.com/teacher/${slug.join("/")}`;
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

export default async function TeacherLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const parts = slug || [];
  const dept = parts.length > 1 ? parts[0].toUpperCase() : "DIU";
  const initial = (parts[parts.length - 1] || "Faculty").toUpperCase();
  const pageUrl = `https://www.diusync.com/teacher/${parts.join("/")}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: `${initial} (${dept})`,
        jobTitle: "Faculty Member",
        worksFor: {
          "@type": "EducationalOrganization",
          name: "Daffodil International University",
        },
        url: pageUrl,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://www.diusync.com" },
          { "@type": "ListItem", position: 2, name: "Faculty", item: "https://www.diusync.com/faculty" },
          { "@type": "ListItem", position: 3, name: `${initial} (${dept})`, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
