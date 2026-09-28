import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Academic Portal | DIU Sync',
  description: 'View DIU academic announcements, exams, and assignment deadlines.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Academic Portal | DIU Sync'],
  openGraph: {
    title: 'Academic Portal | DIU Sync',
    description: 'View DIU academic announcements, exams, and assignment deadlines.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Academic Portal | DIU Sync',
    description: 'View DIU academic announcements, exams, and assignment deadlines.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
