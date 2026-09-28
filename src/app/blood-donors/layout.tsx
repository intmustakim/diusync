import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Blood Donors | DIU Sync',
  description: 'Find and connect with blood donors within the Daffodil International University (DIU) community for emergency medical needs.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'Blood Donors | DIU Sync'],
  openGraph: {
    title: 'Blood Donors | DIU Sync',
    description: 'Find and connect with blood donors within the Daffodil International University (DIU) community for emergency medical needs.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blood Donors | DIU Sync',
    description: 'Find and connect with blood donors within the Daffodil International University (DIU) community for emergency medical needs.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
