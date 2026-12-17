import { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    absolute: 'Promote on DIU Sync',
  },
  description: 'High-impact banner campaigns and campus brand partnerships designed to connect you directly with students and faculty.',
  keywords: [
    'DIU Promotion', 'DIU Advertising', 'DIU Campus Partnership', 'Daffodil International University Promotion',
    'DIU Student Sponsor', 'DIU Event Promotion', 'DIU Club Sponsorship', 'DIU Sync Ads',
    'DIU Brand Promotion', 'DIU Student Reach', 'DIU Campus Media', 'DIU Campus Marketing',
    'DIUSync Promotion', 'Daffodil University Marketing', 'DIU Student Community Ads', 'DIU Sponsor'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/promotion',
  },
  openGraph: {
    title: 'Promote on DIU Sync',
    description: 'High-impact banner campaigns and campus brand partnerships designed to connect you directly with students and faculty.',
    url: 'https://www.diusync.com/promotion',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/promotion/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Promote on DIU Sync',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Promote on DIU Sync',
    description: 'High-impact banner campaigns and campus brand partnerships designed to connect you directly with students and faculty.',
    images: ['https://www.diusync.com/promotion/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
