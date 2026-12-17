import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Registered Courses & Routine | DIU Sync',
  description: 'View schedule and room numbers for all your registered courses for the current semester at Daffodil International University (DIU).',
  keywords: [
    'DIU Registered Courses', 'DIU Enrolled Courses', 'DIU Course Routine',
    'DIU Semester Courses', 'Daffodil University Registered Courses'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/registered-courses',
  },
  openGraph: {
    title: 'Registered Courses & Routine | DIU Sync',
    description: 'View schedules and room numbers for your registered courses at DIU.',
    url: 'https://www.diusync.com/registered-courses',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/registered-courses/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Registered Courses & Routine - DIU Sync',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Registered Courses & Routine | DIU Sync',
    description: 'View schedules and room numbers for your registered courses at DIU.',
    images: ['https://www.diusync.com/registered-courses/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
