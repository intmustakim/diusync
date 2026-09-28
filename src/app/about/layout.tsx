import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About | DIU Sync',
  description: 'Learn more about DIU Sync, the platform designed to simplify academic life for students of Daffodil International University.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'About | DIU Sync'],
  openGraph: {
    title: 'About | DIU Sync',
    description: 'Learn more about DIU Sync, the platform designed to simplify academic life for students of Daffodil International University.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About | DIU Sync',
    description: 'Learn more about DIU Sync, the platform designed to simplify academic life for students of Daffodil International University.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
