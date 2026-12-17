import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Empty Rooms & Room Schedule Finder | DIU Sync',
  description: 'Find currently empty classrooms, check full daily class schedules, and track real-time room occupancy across DIU campuses (Ashulia, DSC, Dhanmondi).',
  keywords: [
    'DIU Empty Rooms', 'DIU Room Status', 'DIU Room Schedule', 'DIU Free Classrooms', 'DIU Vacant Rooms', 'DIU Study Space',
    'DIU Campus Empty Rooms', 'Daffodil University Empty Rooms', 'DIU Ashulia Free Rooms',
    'DIU Room Finder', 'DIU Classrooms Today', 'DIU Room Routine'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/empty-rooms',
  },
  openGraph: {
    title: 'Empty Rooms & Room Schedule Finder | DIU Sync',
    description: 'Find currently empty classrooms and check daily room occupancy schedules across Daffodil International University campuses.',
    url: 'https://www.diusync.com/empty-rooms',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/empty-rooms/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Empty Rooms & Classroom Finder',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Empty Rooms & Room Schedule Finder | DIU Sync',
    description: 'Find vacant classrooms and check full daily schedules for any DIU room.',
    images: ['https://www.diusync.com/empty-rooms/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
