import type { Metadata } from "next";
import { buildDynamicOgUrl } from "@/lib/og-banner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string; initial: string }>;
}): Promise<Metadata> {
  const { dept, initial } = await params;
  const upperDept = (dept || "DIU").toUpperCase();
  const cleanInitial = (
    initial.includes("-") ? initial.split("-").pop()! : initial
  ).toUpperCase();

  const title = `${cleanInitial} (${upperDept}) Faculty Profile & Routine | DIUSync`;
  const description = `View faculty profile, designation, contact email, counseling hours, and weekly class schedule for ${cleanInitial} in ${upperDept} at Daffodil International University (DIU).`;
  const canonicalUrl = `https://www.diusync.com/faculty/${encodeURIComponent(dept.toLowerCase())}/${encodeURIComponent(initial.toLowerCase())}`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "faculty-profile",
    title: `${cleanInitial} (${upperDept})`,
    highlight: "Faculty Profile.",
    description,
    badge: `${upperDept} FACULTY`,
    path: `/faculty/${dept}/${initial}`,
  });

  return {
    title,
    description,
    keywords: [
      `${cleanInitial} DIU`,
      `${cleanInitial} ${upperDept} DIU`,
      `DIU faculty ${cleanInitial}`,
      `${cleanInitial} class routine`,
      "DIU Faculty Directory",
      "Daffodil International University Faculty",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "DIU Sync",
      type: "profile",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${cleanInitial} (${upperDept}) Faculty Profile - DIUSync`,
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

export default async function FacultyProfileLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ dept: string; initial: string }>;
}) {
  const { dept, initial } = await params;
  const upperDept = (dept || "DIU").toUpperCase();
  const cleanInitial = (
    initial.includes("-") ? initial.split("-").pop()! : initial
  ).toUpperCase();
  const pageUrl = `https://www.diusync.com/faculty/${encodeURIComponent(dept.toLowerCase())}/${encodeURIComponent(initial.toLowerCase())}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: `${cleanInitial} (${upperDept})`,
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
          { "@type": "ListItem", position: 2, name: "Faculty Directory", item: "https://www.diusync.com/faculty" },
          { "@type": "ListItem", position: 3, name: `${cleanInitial} (${upperDept})`, item: pageUrl },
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
