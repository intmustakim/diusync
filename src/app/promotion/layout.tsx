import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Promotion & Campus Partnerships | DIU Sync',
  description: 'Promote your brand, club, event, or student startup to thousands of Daffodil International University (DIU) students with verified campus promotion on DIU Sync.',
  keywords: [
    'DIU Promotion', 'DIU Advertising', 'DIU Campus Partnership', 'Daffodil International University Promotion',
    'DIU Student Sponsor', 'DIU Event Promotion', 'DIU Club Sponsorship', 'DIU Sync Ads',
    'DIU Brand Promotion', 'DIU Student Reach', 'DIU Campus Media', 'DIU Campus Marketing',
    'DIUSync Promotion', 'Daffodil University Marketing', 'DIU Student Community Ads', 'DIU Sponsor'
  ],
  alternates: {
    canonical: 'https://diusync.com/promotion',
  },
  openGraph: {
    title: 'Promotion & Campus Partnerships | DIU Sync',
    description: 'Reach thousands of active Daffodil International University students daily. Promote events, club campaigns, software products, and youth brands on DIU Sync.',
    url: 'https://diusync.com/promotion',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://diusync.com/logo.png',
        width: 1200,
        height: 630,
        alt: 'DIU Sync Campus Promotion & Partnerships',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Promotion & Campus Partnerships | DIU Sync',
    description: 'Reach thousands of active Daffodil International University students daily with DIU Sync campus advertising.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
