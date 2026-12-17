import type { Metadata } from "next";
import { buildDynamicOgUrl } from "@/lib/og-banner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string; batch: string }>;
}): Promise<Metadata> {
  const { dept, batch } = await params;
  const upperDept = (dept || "").toUpperCase();
  const title = `${upperDept} Batch ${batch} Exam Routine | DIUSync`;
  const description = `View midterm and final examination schedules, seat plans, and dates for ${upperDept} Batch ${batch} at Daffodil International University.`;
  const canonicalUrl = `https://www.diusync.com/exams/${dept}/${batch}/all`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "exams-batch",
    title: `${upperDept} Batch ${batch} Exam`,
    highlight: "Schedule.",
    description,
    badge: `${upperDept} EXAMS • ${batch}`,
    path: `/exams/${dept}/${batch}`,
  });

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
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${upperDept} Batch ${batch} Exam Routine`,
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

export default function BatchExamsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

