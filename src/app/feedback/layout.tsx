import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Student Feedback, Help Desk & Feature Requests | DIU Sync',
  description: 'Submit feedback, report routine bugs, request new academic features, or contact the DIU Sync team for help and improvements.',
  keywords: [
    'DIU Feedback', 'DIU Sync Help Desk', 'DIU Routine Bug Report',
    'DIU Sync Suggestions', 'DIU Student Support', 'Daffodil University Feedback'
  ],
  alternates: {
    canonical: 'https://diusync.com/feedback',
  },
  openGraph: {
    title: 'Student Feedback & Help Desk | DIU Sync',
    description: 'Share your feedback, report issues, and request features for DIU Sync.',
    url: 'https://diusync.com/feedback',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Student Feedback & Help Desk | DIU Sync',
    description: 'Share your feedback, report issues, and request features for DIU Sync.',
    images: ['https://diusync.com/logo.png'],
  },
};

export default function FeedbackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
