import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Empty Rooms Finder | DIU Sync',
  description: 'Find currently empty classrooms and study spaces across DIU campuses (Ashulia, DSC, Dhanmondi) for studying, group meetings, and relaxation.',
  keywords: [
    'DIU Empty Rooms', 'DIU Free Classrooms', 'DIU Vacant Rooms', 'DIU Study Space',
    'DIU Campus Empty Rooms', 'Daffodil University Empty Rooms', 'DIU Ashulia Free Rooms',
    'DIU Room Finder', 'DIU Classrooms Today'
  ],
  alternates: {
    canonical: 'https://diusync.com/empty-rooms',
  },
  openGraph: {
    title: 'Empty Rooms Finder | DIU Sync',
    description: 'Find currently empty classrooms and study spaces across Daffodil International University campuses.',
    url: 'https://diusync.com/empty-rooms',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Empty Rooms Finder | DIU Sync',
    description: 'Find currently vacant classrooms and study rooms across DIU.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
