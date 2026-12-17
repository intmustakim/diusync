import type { Metadata } from "next";
import { buildDynamicOgUrl } from "@/lib/og-banner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string; batch: string }>;
}): Promise<Metadata> {
  const { dept, batch } = await params;
  const upperDept = (dept || "").toUpperCase();
  const title = `${upperDept} Batch ${batch} Class Routine | DIUSync`;
  const description = `View class routines, schedules, and section timetables for ${upperDept} Batch ${batch} at Daffodil International University.`;
  const canonicalUrl = `https://www.diusync.com/routine/${dept}/${batch}/all`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "routine-batch",
    title: `${upperDept} Batch ${batch} Class`,
    highlight: "Routine.",
    description,
    badge: `${upperDept} • BATCH ${batch}`,
    path: `/routine/${dept}/${batch}`,
  });

  return {
    title,
    description,
    keywords: [
      `${upperDept} Batch ${batch}`,
      `${upperDept} Batch ${batch} routine`,
      `DIU ${upperDept} ${batch}`,
      "DIU Routine",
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
          alt: `${upperDept} Batch ${batch} Class Routine`,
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

export default function BatchRoutineLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

