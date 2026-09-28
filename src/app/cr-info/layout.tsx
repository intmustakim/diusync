import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CR Information | DIU Sync',
  description: 'Find contact information for Class Representatives (CR) across all departments at DIU.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'CR Information | DIU Sync'],
  openGraph: {
    title: 'CR Information | DIU Sync',
    description: 'Find contact information for Class Representatives (CR) across all departments at DIU.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CR Information | DIU Sync',
    description: 'Find contact information for Class Representatives (CR) across all departments at DIU.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
