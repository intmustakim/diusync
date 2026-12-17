import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Academic Portal & Notices | DIU Sync',
  description: 'Access the latest DIU academic notices, examination schedules, assignment deadlines, and campus announcements for Daffodil International University students.',
  keywords: [
    'DIU Academic Portal', 'DIU Academic Notice', 'DIU Exam Routine', 'DIU Midterm Schedule',
    'DIU Final Exam Schedule', 'DIU Notice Board', 'Daffodil University Notices', 'DIU Academic Calendar'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/academic',
  },
  openGraph: {
    title: 'Academic Portal & Notices | DIU Sync',
    description: 'Access the latest DIU academic notices, exams, and announcements.',
    url: 'https://www.diusync.com/academic',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/academic/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Sync Academic Hub & Notices',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Academic Portal & Notices | DIU Sync',
    description: 'Check official DIU notices, exams, and academic announcements.',
    images: ['https://www.diusync.com/academic/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
