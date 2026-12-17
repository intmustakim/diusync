import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Support & Feedback | DIU Sync',
  description: 'Submit feedback, report routine bugs, request new academic features, or contact the DIU Sync team for help and improvements.',
  keywords: [
    'DIU Feedback', 'DIU Sync Help Desk', 'DIU Routine Bug Report',
    'DIU Sync Suggestions', 'DIU Student Support', 'Daffodil University Feedback'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/feedback',
  },
  openGraph: {
    title: 'Support & Feedback | DIU Sync',
    description: 'Share your feedback, report issues, and request features for DIU Sync.',
    url: 'https://www.diusync.com/feedback',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/feedback/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Support & Student Feedback - DIU Sync',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Support & Feedback | DIU Sync',
    description: 'Share your feedback, report issues, and request features for DIU Sync.',
    images: ['https://www.diusync.com/feedback/opengraph-image'],
  },
};

export default function FeedbackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
