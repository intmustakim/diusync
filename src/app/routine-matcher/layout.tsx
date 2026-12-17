import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Routine Matcher & Friend Schedule Comparison | DIU Sync',
  description: 'Compare class routines with campus friends to find common free slots, hanging out time, and study group hours at Daffodil International University (DIU).',
  keywords: [
    'DIU Routine Matcher', 'DIU Compare Routines', 'DIU Friend Schedule',
    'DIU Free Time Finder', 'Daffodil Class Routine Matcher', 'DIU Common Free Slots'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/routine-matcher',
  },
  openGraph: {
    title: 'Routine Matcher & Friend Schedule Comparison | DIU Sync',
    description: 'Compare class routines with friends to find common free time at Daffodil International University.',
    url: 'https://www.diusync.com/routine-matcher',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/routine-matcher/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Routine Matcher & Friend Schedule Comparison - DIU Sync',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Routine Matcher & Friend Schedule Comparison | DIU Sync',
    description: 'Compare class routines with friends to find common free time at DIU.',
    images: ['https://www.diusync.com/routine-matcher/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
