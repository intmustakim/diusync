import { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    absolute: 'Blood Donors Directory – DIU Sync',
  },
  description: 'Find student blood donors on campus or register yourself to help save lives.',
  keywords: [
    'DIU Blood Donors', 'DIU Blood Group', 'DIU Emergency Blood', 'Daffodil University Blood Club',
    'DIU Blood Bank', 'DIU Student Blood Donors', 'DIU Ashulia Blood Donors', 'DIU Blood Search'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/blood-donors',
  },
  openGraph: {
    title: 'Blood Donors Directory – DIU Sync',
    description: 'Find student blood donors on campus or register yourself to help save lives.',
    url: 'https://www.diusync.com/blood-donors',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/blood-donors/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Blood Donors Directory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blood Donors Directory – DIU Sync',
    description: 'Find student blood donors on campus or register yourself to help save lives.',
    images: ['https://www.diusync.com/blood-donors/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
