import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'DIU Class Routine & Schedule | DIU Sync',
  description: 'Search and view class routines, section schedules, and laboratory timings across all 14 departments at Daffodil International University (DIU).',
  keywords: [
    'DIU Routine', 'DIU Class Routine', 'DIU Class Schedule', 'DIU Department Routine',
    'DIU SWE Routine', 'DIU CSE Routine', 'DIU EEE Routine', 'DIU BBA Routine',
    'Daffodil University Class Routine', 'DIU Routine Online', 'DIU Section Routine'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/routine',
  },
  openGraph: {
    title: 'DIU Class Routine & Schedule | DIU Sync',
    description: 'Search and view class routines and section schedules across all DIU departments.',
    url: 'https://www.diusync.com/routine',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/routine/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Class Routine - DIUSync',
      }
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DIU Class Routine & Schedule | DIU Sync',
    description: 'Search and view class routines and section schedules across all DIU departments.',
    images: ['https://www.diusync.com/routine/opengraph-image'],
  },
};

export default function RoutineLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

