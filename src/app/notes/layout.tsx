import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Student Notes & Study Pad | DIU Sync',
  description: 'Quickly take and organize course notes, assignment reminders, exam topics, and lecture summaries on DIU Sync.',
  keywords: [
    'DIU Student Notes', 'DIU Study Pad', 'DIU Lecture Notes',
    'DIU Notes App', 'Daffodil University Notes', 'DIU Study Organizer'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/notes',
  },
  openGraph: {
    title: 'Student Notes & Study Pad | DIU Sync',
    description: 'Organize course notes, lecture summaries, and study points at Daffodil International University.',
    url: 'https://www.diusync.com/notes',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/notes/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Student Notes & Study Pad - DIU Sync',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Student Notes & Study Pad | DIU Sync',
    description: 'Organize course notes and study points on DIU Sync.',
    images: ['https://www.diusync.com/notes/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
