import type { Metadata } from "next";
import { buildDynamicOgUrl } from "@/lib/og-banner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string; batch: string; slug: string[] }>;
}): Promise<Metadata> {
  const unwrappedParams = await params;
  const dept = unwrappedParams.dept.toUpperCase();
  const batch = unwrappedParams.batch;
  const slug = (unwrappedParams.slug || []).map((s) => s.toUpperCase());

  let section = "All Sections";
  if (slug.length >= 2) {
    section = `${slug[0]}-${slug[1]}`;
  } else if (slug.length === 1 && slug[0] !== "ALL") {
    section = slug[0];
  }

  const title = `${dept} Batch ${batch} Section ${section} Routine | DIUSync`;
  const description = `View the live class routine, lecture timings, laboratory sessions, and room schedules for ${dept} Batch ${batch} Section ${section} at Daffodil International University.`;
  const canonicalUrl = `https://www.diusync.com/routine/${unwrappedParams.dept}/${unwrappedParams.batch}/${(unwrappedParams.slug || []).join("/")}`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "routine-batch",
    title: `${dept} ${batch} Section ${section}`,
    highlight: "Routine.",
    description,
    badge: `${dept} • ${batch} (${section})`,
    path: `/routine/${unwrappedParams.dept}/${unwrappedParams.batch}/${(unwrappedParams.slug || []).join("/")}`,
  });

  return {
    title,
    description,
    keywords: [
      `${dept} routine`,
      `${dept} Batch ${batch} routine`,
      `${dept} Section ${section} class routine`,
      `DIU ${dept} routine`,
      `Daffodil University ${dept} schedule`,
      'DIU Class Routine',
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
          alt: `${dept} Batch ${batch} Section ${section} Routine`,
        },
      ],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function RoutineSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ dept: string; batch: string; slug: string[] }>;
}) {
  const { dept, batch, slug } = await params;
  const upperDept = (dept || "").toUpperCase();
  const section = (slug || []).join("-").toUpperCase() || "ALL";
  const pageUrl = `https://www.diusync.com/routine/${dept}/${batch}/${(slug || []).join("/")}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: `${upperDept} Batch ${batch} Section ${section} Class Routine`,
        description: `Live DIU class routine, room numbers, and teacher schedules for ${upperDept} Batch ${batch} Section ${section}.`,
        url: pageUrl,
        isPartOf: { "@id": "https://www.diusync.com/#website" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://www.diusync.com" },
          { "@type": "ListItem", position: 2, name: `${upperDept} Routine`, item: `https://www.diusync.com/routine/${dept}` },
          { "@type": "ListItem", position: 3, name: `Batch ${batch} (${section})`, item: pageUrl },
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
