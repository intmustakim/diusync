import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us | DIU Sync',
  description: 'Get in touch with the DIU Sync team. Connect for queries, student support, bug reports, feature requests, or collaborations for Daffodil International University.',
  keywords: [
    'DIU Sync Contact', 'DIU Sync Support', 'DIU Helpline', 'DIU Student Support',
    'DIU Routine Support', 'Daffodil International University Help', 'DIU Developer Contact',
    'DIU Sync Feedback', 'DIUSync Telegram', 'DIUSync Facebook', 'DIU Student Help Desk',
    'DIU Community Contact'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/contact',
  },
  openGraph: {
    title: 'Contact Us | DIU Sync',
    description: 'Get in touch with the DIU Sync team for queries, student support, feedback, or collaborations for Daffodil International University.',
    url: 'https://www.diusync.com/contact',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/contact/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Sync Contact & Support',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Us | DIU Sync',
    description: 'Get in touch with the DIU Sync team for queries, student support, and feedback.',
    images: ['https://www.diusync.com/contact/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
