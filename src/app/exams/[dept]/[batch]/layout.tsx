import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string; batch: string }>;
}): Promise<Metadata> {
  const { dept, batch } = await params;
  const upperDept = (dept || "").toUpperCase();
  const title = `${upperDept} Batch ${batch} Exam Routine | DIUSync`;
  const description = `View midterm and final examination schedules, seat plans, and dates for ${upperDept} Batch ${batch} at Daffodil International University.`;
  const canonicalUrl = `https://diusync.com/exams/${dept}/${batch}/all`;

  return {
    title,
    description,
    keywords: [
      `${upperDept} Batch ${batch} exam`,
      `${upperDept} Batch ${batch} exam routine`,
      `DIU ${upperDept} ${batch} exam`,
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

export default function BatchExamsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

