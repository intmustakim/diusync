import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Routine | DIU Sync',
  description: 'View your personalized daily class routine and schedule.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'My Routine | DIU Sync'],
  openGraph: {
    title: 'My Routine | DIU Sync',
    description: 'View your personalized daily class routine and schedule.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'My Routine | DIU Sync',
    description: 'View your personalized daily class routine and schedule.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
