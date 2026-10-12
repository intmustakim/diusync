import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'All Tools & Navigation Menu | DIU Sync',
  description: 'Explore all tools and features on DIU Sync: Routine, Batch List, Empty Rooms, CGPA Calculator, Bus Schedule, Faculty Directory, Blood Donors, and more.',
  keywords: [
    'DIU Tools', 'DIU Student Tools', 'DIU Services', 'DIU Menu',
    'DIUSync Features', 'Daffodil University Student Portal Tools'
  ],
  alternates: {
    canonical: 'https://diusync.com/menu',
  },
  openGraph: {
    title: 'All Tools & Navigation Menu | DIU Sync',
    description: 'Explore all DIU Sync tools: Routine, Empty Rooms, CGPA Calculator, Bus Schedule, and more.',
    url: 'https://diusync.com/menu',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'All Tools & Navigation Menu | DIU Sync',
    description: 'Explore all tools and campus features on DIU Sync.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
