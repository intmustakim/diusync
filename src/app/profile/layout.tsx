import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Student Profile & Preferences | DIU Sync',
  description: 'Manage your student profile, routine batch selections, campus notifications, and device preferences on DIU Sync.',
  keywords: [
    'DIU Student Profile', 'DIU Routine Preferences', 'DIU Student Settings',
    'DIUSync Profile', 'Daffodil University Student Preferences'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/profile',
  },
  openGraph: {
    title: 'Student Profile & Preferences | DIU Sync',
    description: 'Manage your routine preferences and student settings on DIU Sync.',
    url: 'https://www.diusync.com/profile',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/profile/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Student Profile & Preferences - DIU Sync',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Student Profile & Preferences | DIU Sync',
    description: 'Manage your routine preferences on DIU Sync.',
    images: ['https://www.diusync.com/profile/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
