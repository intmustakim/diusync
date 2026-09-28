import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profile | DIU Sync',
  description: 'Manage your DIU Sync student or CR profile.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Profile | DIU Sync'],
  openGraph: {
    title: 'Profile | DIU Sync',
    description: 'Manage your DIU Sync student or CR profile.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Profile | DIU Sync',
    description: 'Manage your DIU Sync student or CR profile.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
