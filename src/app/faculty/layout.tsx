import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Faculty Directory & Teacher Routines | DIU Sync',
  description: 'Search faculty members, teacher profiles, counselling hours, room locations, email, and class routines across all departments at Daffodil International University (DIU).',
  keywords: [
    'DIU Faculty', 'DIU Teachers Directory', 'DIU Faculty Routine', 'DIU Counselling Hours',
    'DIU Teacher Contact', 'Daffodil University Faculty', 'DIU Teacher Routine',
    'DIU CSE Faculty', 'DIU SWE Faculty', 'DIU Faculty Profile'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/faculty',
  },
  openGraph: {
    title: 'Faculty Directory & Teacher Routines | DIU Sync',
    description: 'Find faculty profiles, counseling hours, and class routines at Daffodil International University.',
    url: 'https://www.diusync.com/faculty',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/faculty/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Faculty Directory & Teacher Routines',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Faculty Directory & Teacher Routines | DIU Sync',
    description: 'Search faculty profiles, counseling hours, and routines at DIU.',
    images: ['https://www.diusync.com/faculty/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
