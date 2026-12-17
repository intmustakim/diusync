import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About DIU Sync | The Smart Academic Platform',
  description: 'Learn about DIU Sync, the community-driven platform designed to simplify academic life, class routines, and daily campus workflows for students at Daffodil International University (DIU).',
  keywords: [
    'About DIU Sync', 'DIU Sync Mission', 'Daffodil International University Routine Platform',
    'DIU Student Portal Platform', 'DIU Developer Community'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/about',
  },
  openGraph: {
    title: 'About DIU Sync | The Smart Academic Platform',
    description: 'Learn about DIU Sync, built for Daffodil International University students.',
    url: 'https://www.diusync.com/about',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/about/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'About DIU Sync - Smart Academic Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About DIU Sync | The Smart Academic Platform',
    description: 'Learn about DIU Sync, the smart academic platform for Daffodil students.',
    images: ['https://www.diusync.com/about/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
