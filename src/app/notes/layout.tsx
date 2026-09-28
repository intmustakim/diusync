import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Study Materials & Notes | DIU Sync',
  description: 'Access and share study materials, lecture slides, and notes for DIU courses.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Study Materials & Notes | DIU Sync'],
  openGraph: {
    title: 'Study Materials & Notes | DIU Sync',
    description: 'Access and share study materials, lecture slides, and notes for DIU courses.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Study Materials & Notes | DIU Sync',
    description: 'Access and share study materials, lecture slides, and notes for DIU courses.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
