import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CR Directory & Contacts | DIU Sync',
  description: 'Find contact details and information for Class Representatives (CRs) across all departments, batches, and sections at Daffodil International University (DIU).',
  keywords: [
    'DIU CR Info', 'DIU Class Representative', 'DIU CR Contact', 'DIU CR Directory',
    'Daffodil University CR', 'DIU Batch CR', 'DIU Section CR Contact'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/cr-info',
  },
  openGraph: {
    title: 'CR Directory & Contacts | DIU Sync',
    description: 'Find contact details for Class Representatives (CRs) across DIU departments and batches.',
    url: 'https://www.diusync.com/cr-info',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/cr-info/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Class Representative Directory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CR Directory & Contacts | DIU Sync',
    description: 'Find contact details for DIU Class Representatives.',
    images: ['https://www.diusync.com/cr-info/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
