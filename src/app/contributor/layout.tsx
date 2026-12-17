import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contributors & Hall of Fame | DIU Sync',
  description: 'Meet the passionate developers, contributors, and student ambassadors behind DIU Sync who empower students across Daffodil International University.',
  keywords: [
    'DIU Sync Contributors', 'DIU Sync Team', 'DIU Developers', 'DIU Open Source',
    'Daffodil University Developers', 'DIU Hall of Fame', 'DIUSync GitHub',
    'DIU Student Contributors', 'DIU Student Projects', 'DIU Software Engineering Contributors'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/contributor',
  },
  openGraph: {
    title: 'Contributors & Hall of Fame | DIU Sync',
    description: 'Meet the passionate developers, contributors, and student ambassadors behind DIU Sync who empower students across Daffodil International University.',
    url: 'https://www.diusync.com/contributor',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/contributor/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Sync Contributors & Hall of Fame',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contributors & Hall of Fame | DIU Sync',
    description: 'Meet the developers and student ambassadors behind DIU Sync.',
    images: ['https://www.diusync.com/contributor/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
