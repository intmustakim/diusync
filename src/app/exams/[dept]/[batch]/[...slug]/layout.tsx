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

  const title = `${dept} Batch ${batch} (${section}) Exam Routine | DIUSync`;
  const description = `View official midterm and final examination schedule, course exam dates, and room seat plans for ${dept} Batch ${batch} ${section} at Daffodil International University.`;
  const canonicalUrl = `https://www.diusync.com/exams/${unwrappedParams.dept}/${unwrappedParams.batch}/${(unwrappedParams.slug || []).join("/")}`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "exams-batch",
    title: `${dept} ${batch} (${section}) Exam`,
    highlight: "Schedule.",
    description,
    badge: `${dept} EXAMS • ${batch}`,
    path: `/exams/${unwrappedParams.dept}/${unwrappedParams.batch}/${(unwrappedParams.slug || []).join("/")}`,
  });

  return {
    title,
    description,
    keywords: [
      `${dept} exam routine`,
      `${dept} Batch ${batch} exam`,
      `${dept} Section ${section} exam schedule`,
      `DIU ${dept} exam routine`,
      `Daffodil University ${dept} exam schedule`,
      'DIU Exam Routine',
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
          alt: `${dept} Batch ${batch} Exam Routine`,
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

export default function ExamSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

