import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Registered Courses | DIU Sync',
  description: 'View and manage your registered courses for the current semester at DIU.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Registered Courses | DIU Sync'],
  openGraph: {
    title: 'Registered Courses | DIU Sync',
    description: 'View and manage your registered courses for the current semester at DIU.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Registered Courses | DIU Sync',
    description: 'View and manage your registered courses for the current semester at DIU.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
