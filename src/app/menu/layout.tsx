import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Menu | DIU Sync',
  description: 'Navigate through all the features and tools available in DIU Sync.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Menu | DIU Sync'],
  openGraph: {
    title: 'Menu | DIU Sync',
    description: 'Navigate through all the features and tools available in DIU Sync.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Menu | DIU Sync',
    description: 'Navigate through all the features and tools available in DIU Sync.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
