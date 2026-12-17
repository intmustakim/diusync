import type { Metadata } from "next";
import { fetchQuestionDetail } from "@/lib/questionbank";
import { buildDynamicOgUrl } from "@/lib/og-banner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string; copy: string }>;
}): Promise<Metadata> {
  const { id, copy } = await params;
  try {
    const question = await fetchQuestionDetail(id);
    if (!question) {
      return {
        title: `Question Copy ${copy.toUpperCase()} | DIU Question Bank`,
        description: "View question paper copy on DIU Sync Question Bank.",
      };
    }

    const courseTitle = question.course?.name || "Course Exam";
    const examType = question.examType?.name || "Question Paper";
    const semester = question.semester?.name || "DIU";
    const department = question.department?.name || "Daffodil International University";

    const title = `${courseTitle} - ${examType} (${semester}) Copy ${copy.toUpperCase()} | DIU Question Bank`;
    const description = `View copy ${copy.toUpperCase()} of ${courseTitle} ${examType} exam paper for ${semester} (${department}) at Daffodil International University on DIUSync.`;
    const canonicalUrl = `https://www.diusync.com/questionbank/${id}/${copy}`;
    const ogImageUrl = buildDynamicOgUrl({
      page: "question-detail",
      title: courseTitle,
      highlight: `${examType} • ${copy.toUpperCase()}`,
      description,
      badge: `${semester} • COPY ${copy.toUpperCase()}`,
      path: `/questionbank/${id}/${copy}`,
    });

    return {
      title,
      description,
      keywords: [
        `${courseTitle} question paper`,
        `${courseTitle} ${examType}`,
        `DIU ${examType} question`,
        `${department} past papers`,
        "DIU Question Bank",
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
            alt: `${courseTitle} ${examType} Copy ${copy.toUpperCase()}`,
          },
        ],
        type: "article",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImageUrl],
      },
    };
  } catch {
    return {
      title: "Question Paper | DIU Question Bank",
      description: "View question papers on DIU Sync Question Bank.",
    };
  }
}

export default function QuestionCopyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
