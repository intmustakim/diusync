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
    canonical: 'https://diusync.com/blood-donors',
  },
  openGraph: {
    title: 'Blood Donors Directory – DIU Sync',
    description: 'Find student blood donors on campus or register yourself to help save lives.',
    url: 'https://diusync.com/blood-donors',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blood Donors Directory – DIU Sync',
    description: 'Find student blood donors on campus or register yourself to help save lives.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
