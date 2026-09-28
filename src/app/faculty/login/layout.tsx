import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Faculty Login | DIU Sync',
  description: 'Login portal for Daffodil International University faculty members.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Faculty Login | DIU Sync'],
  openGraph: {
    title: 'Faculty Login | DIU Sync',
    description: 'Login portal for Daffodil International University faculty members.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Faculty Login | DIU Sync',
    description: 'Login portal for Daffodil International University faculty members.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
