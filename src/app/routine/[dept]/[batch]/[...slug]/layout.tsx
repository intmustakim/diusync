import type { Metadata } from "next";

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
  const canonicalUrl = `https://diusync.com/routine/${unwrappedParams.dept}/${unwrappedParams.batch}/${(unwrappedParams.slug || []).join("/")}`;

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
          url: "https://diusync.com/opengraph-image",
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
      images: ["https://diusync.com/opengraph-image"],
    },
  };
}

export default function RoutineSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
