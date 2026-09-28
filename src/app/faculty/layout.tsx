import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Faculty Portal | DIU Sync',
  description: 'The portal for Daffodil International University faculty members to manage schedules and announcements.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Faculty Portal | DIU Sync'],
  openGraph: {
    title: 'Faculty Portal | DIU Sync',
    description: 'The portal for Daffodil International University faculty members to manage schedules and announcements.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Faculty Portal | DIU Sync',
    description: 'The portal for Daffodil International University faculty members to manage schedules and announcements.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
