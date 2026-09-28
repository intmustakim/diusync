import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Custom Routine | DIU Sync',
  description: 'Create and manage your personalized custom class schedule and study routine.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Custom Routine | DIU Sync'],
  openGraph: {
    title: 'Custom Routine | DIU Sync',
    description: 'Create and manage your personalized custom class schedule and study routine.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Custom Routine | DIU Sync',
    description: 'Create and manage your personalized custom class schedule and study routine.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
