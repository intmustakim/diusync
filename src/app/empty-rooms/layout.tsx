import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Empty Rooms | DIU Sync',
  description: 'Find currently empty rooms for studying or hanging out at Daffodil International University.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Empty Rooms | DIU Sync'],
  openGraph: {
    title: 'Empty Rooms | DIU Sync',
    description: 'Find currently empty rooms for studying or hanging out at Daffodil International University.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Empty Rooms | DIU Sync',
    description: 'Find currently empty rooms for studying or hanging out at Daffodil International University.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
