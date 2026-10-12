import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Blood Donors Directory | DIU Sync',
  description: 'Find verified emergency blood donors within the Daffodil International University (DIU) community. Search by blood group, campus, and availability.',
  keywords: [
    'DIU Blood Donors', 'DIU Blood Group', 'DIU Emergency Blood', 'Daffodil University Blood Club',
    'DIU Blood Bank', 'DIU Student Blood Donors', 'DIU Ashulia Blood Donors', 'DIU Blood Search'
  ],
  alternates: {
    canonical: 'https://diusync.com/blood-donors',
  },
  openGraph: {
    title: 'Blood Donors Directory | DIU Sync',
    description: 'Find verified blood donors in the Daffodil International University student community for medical emergencies.',
    url: 'https://diusync.com/blood-donors',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blood Donors Directory | DIU Sync',
    description: 'Find emergency blood donors within the DIU student network.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
