import { Metadata } from 'next';
import { fetchQuestionDetail } from '@/lib/questionbank';
import { buildDynamicOgUrl } from '@/lib/og-banner';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const question = await fetchQuestionDetail(id);
    if (!question) {
      return {
        title: 'Question Paper | DIU Question Bank',
        description: 'View question papers on DIU Sync Question Bank.',
      };
    }

    const courseTitle = question.course?.name || 'Course Exam';
    const examType = question.examType?.name || 'Question Paper';
    const semester = question.semester?.name || 'DIU';
    const department = question.department?.name || 'Daffodil International University';

    const title = `${courseTitle} - ${examType} (${semester}) | DIU Question Bank`;
    const description = `View and download ${courseTitle} ${examType} exam paper for ${semester} under ${department} at Daffodil International University. Free PDF preview on DIU Sync.`;
    const ogImageUrl = buildDynamicOgUrl({
      page: 'question-detail',
      title: courseTitle,
      highlight: examType,
      description,
      badge: `${semester} • QUESTION BANK`,
      path: `/questionbank/${id}`,
    });

    return {
      title,
      description,
      keywords: [
        `${courseTitle} question paper`,
        `${courseTitle} ${examType}`,
        `${courseTitle} DIU`,
        `DIU ${examType} question`,
        `${department} past papers`,
        'DIU Question Bank',
      ],
      alternates: {
        canonical: `https://www.diusync.com/questionbank/${id}`,
      },
      openGraph: {
        title,
        description,
        url: `https://www.diusync.com/questionbank/${id}`,
        siteName: 'DIU Sync',
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            alt: `${courseTitle} ${examType} - DIU Question Bank`,
          },
        ],
        type: 'article',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImageUrl],
      },
    };
  } catch {
    return {
      title: 'Question Paper | DIU Question Bank',
      description: 'View question papers on DIU Sync Question Bank.',
    };
  }
}

export default function QuestionDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
