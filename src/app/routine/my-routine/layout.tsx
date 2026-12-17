import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Routine - Daily Class Schedule | DIU Sync',
  description: 'View your personalized daily class routine, upcoming lectures, room numbers, and teacher schedules at Daffodil International University (DIU).',
  keywords: [
    'DIU My Routine', 'DIU Today Class', 'DIU Daily Routine', 'DIU Class Schedule Today',
    'DIU Next Class', 'DIU Student Routine', 'DIU Weekly Routine', 'Daffodil Class Schedule Today',
    'DIU Routine Online', 'DIU Live Routine'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/routine/my-routine',
  },
  openGraph: {
    title: 'My Routine - Daily Class Schedule | DIU Sync',
    description: 'View your personalized daily class routine and upcoming lectures at Daffodil International University.',
    url: 'https://www.diusync.com/routine/my-routine',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/routine/my-routine/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'My Routine - Daily Class Schedule | DIU Sync',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'My Routine - Daily Class Schedule | DIU Sync',
    description: 'View your personalized daily class routine and schedule at DIU.',
    images: ['https://www.diusync.com/routine/my-routine/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
