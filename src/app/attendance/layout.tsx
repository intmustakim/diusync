import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Attendance Tracker | DIU Sync',
  description: 'Track your university attendance, calculate percentage, and see how many classes you can skip safely at DIU.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Attendance Tracker | DIU Sync'],
  openGraph: {
    title: 'Attendance Tracker | DIU Sync',
    description: 'Track your university attendance, calculate percentage, and see how many classes you can skip safely at DIU.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Attendance Tracker | DIU Sync',
    description: 'Track your university attendance, calculate percentage, and see how many classes you can skip safely at DIU.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
