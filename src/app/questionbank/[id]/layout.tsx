import { Metadata } from 'next';
import { fetchQuestionDetail } from '@/lib/questionbank';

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
        canonical: `https://diusync.com/questionbank/${id}`,
      },
      openGraph: {
        title,
        description,
        url: `https://diusync.com/questionbank/${id}`,
        siteName: 'DIU Sync',
        images: [
          {
            url: 'https://diusync.com/opengraph-image',
            width: 1200,
            height: 630,
            alt: `${courseTitle} ${examType} - DIU Question Bank`,
          },
          {
            url: 'https://diusync.com/logo.png',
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
        images: ['https://diusync.com/opengraph-image'],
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
