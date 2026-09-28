import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Routine Matcher | DIU Sync',
  description: 'Match your free time with friends and find the perfect time for group studies or hangouts.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Routine Matcher | DIU Sync'],
  openGraph: {
    title: 'Routine Matcher | DIU Sync',
    description: 'Match your free time with friends and find the perfect time for group studies or hangouts.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Routine Matcher | DIU Sync',
    description: 'Match your free time with friends and find the perfect time for group studies or hangouts.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
