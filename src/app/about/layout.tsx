import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About DIU Sync | The Smart Academic Platform',
  description: 'Learn about DIU Sync, the community-driven platform designed to simplify academic life, class routines, and daily campus workflows for students at Daffodil International University (DIU).',
  keywords: [
    'About DIU Sync', 'DIU Sync Mission', 'Daffodil International University Routine Platform',
    'DIU Student Portal Platform', 'DIU Developer Community'
  ],
  alternates: {
    canonical: 'https://diusync.com/about',
  },
  openGraph: {
    title: 'About DIU Sync | The Smart Academic Platform',
    description: 'Learn about DIU Sync, built for Daffodil International University students.',
    url: 'https://diusync.com/about',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About DIU Sync | The Smart Academic Platform',
    description: 'Learn about DIU Sync, the smart academic platform for Daffodil students.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
