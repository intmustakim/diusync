import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'DIU Exam Routine | Midterm & Final Examination Schedule | DIU Sync',
  description: 'Check official midterm and final examination routines, time slots, shift schedules, and room allocations across all departments at Daffodil International University (DIU).',
  keywords: [
    'DIU Exam Routine', 'DIU Midterm Routine', 'DIU Final Routine', 'DIU Exam Schedule',
    'Daffodil University Exam Routine', 'DIU SWE Exam Routine', 'DIU CSE Exam Routine',
    'DIU EEE Exam Routine', 'DIU BBA Exam Routine', 'DIU Exam Seat Plan', 'DIU Exam Dates',
    'DIU Examination Schedule', 'DIU Exam Time Table', 'Daffodil International University Exam Routine'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/exams',
  },
  openGraph: {
    title: 'DIU Exam Routine | Midterm & Final Examination Schedule | DIU Sync',
    description: 'Check official midterm and final exam schedules, shift times, and room allocations for DIU students.',
    url: 'https://www.diusync.com/exams',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/exams/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Exam Routine - DIUSync',
      }
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DIU Exam Routine | Midterm & Final Examination Schedule | DIU Sync',
    description: 'Check official midterm and final exam routines across all DIU departments.',
    images: ['https://www.diusync.com/exams/opengraph-image'],
  },
};

export default function ExamsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": "DIU Exam Routine & Schedule",
            "description": "Midterm and Final examination routines for Daffodil International University students.",
            "url": "https://www.diusync.com/exams",
            "publisher": {
              "@type": "EducationalOrganization",
              "name": "Daffodil International University",
              "alternateName": "DIU",
              "url": "https://daffodilvarsity.edu.bd"
            }
          })
        }}
      />
      {children}
    </>
  );
}

