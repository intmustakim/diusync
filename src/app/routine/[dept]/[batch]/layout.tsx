import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string; batch: string }>;
}): Promise<Metadata> {
  const { dept, batch } = await params;
  const upperDept = (dept || "").toUpperCase();
  const title = `${upperDept} Batch ${batch} Class Routine | DIUSync`;
  const description = `View class routines, schedules, and section timetables for ${upperDept} Batch ${batch} at Daffodil International University.`;
  const canonicalUrl = `https://diusync.com/routine/${dept}/${batch}/all`;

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
          url: "https://diusync.com/opengraph-image",
          width: 1200,
          height: 630,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["https://diusync.com/opengraph-image"],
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

