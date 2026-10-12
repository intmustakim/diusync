import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Registered Courses & Routine | DIU Sync',
  description: 'View schedule and room numbers for all your registered courses for the current semester at Daffodil International University (DIU).',
  keywords: [
    'DIU Registered Courses', 'DIU Enrolled Courses', 'DIU Course Routine',
    'DIU Semester Courses', 'Daffodil University Registered Courses'
  ],
  alternates: {
    canonical: 'https://diusync.com/registered-courses',
  },
  openGraph: {
    title: 'Registered Courses & Routine | DIU Sync',
    description: 'View schedules and room numbers for your registered courses at DIU.',
    url: 'https://diusync.com/registered-courses',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Registered Courses & Routine | DIU Sync',
    description: 'View schedules and room numbers for your registered courses at DIU.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
