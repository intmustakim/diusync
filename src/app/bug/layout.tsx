import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Report a Bug & Issue Tracker | DIU Sync',
  description: 'Report an issue, routine discrepancy, or website bug to help improve DIU Sync for all Daffodil International University students.',
  keywords: [
    'DIU Sync Bug Report', 'Report Issue DIU Sync', 'DIU Routine Error',
    'DIU Class Schedule Issue', 'DIU Feedback', 'DIUSync Help Desk',
    'DIU Student Bug Tracker', 'DIU Issue Reporter'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/bug',
  },
  openGraph: {
    title: 'Report a Bug & Issue Tracker | DIU Sync',
    description: 'Report an issue or routine bug to help improve DIU Sync for all Daffodil International University students.',
    url: 'https://www.diusync.com/bug',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/bug/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Sync Bug Reporter & Issue Tracker',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Report a Bug & Issue Tracker | DIU Sync',
    description: 'Report an issue or routine bug on DIU Sync.',
    images: ['https://www.diusync.com/bug/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
