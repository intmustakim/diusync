import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Batch List | DIU Sync',
  description: 'Browse class routines by batch and section for all departments at DIU.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Batch List | DIU Sync'],
  openGraph: {
    title: 'Batch List | DIU Sync',
    description: 'Browse class routines by batch and section for all departments at DIU.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Batch List | DIU Sync',
    description: 'Browse class routines by batch and section for all departments at DIU.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
