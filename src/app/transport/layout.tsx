import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'DIU Transport & Bus Schedule | DIU Sync',
  description: 'Check updated DIU student bus schedules, routes, departure times, and pickup points across Dhaka (DSC Ashulia, Uttara, Dhanmondi, Mirpur) for Daffodil International University.',
  keywords: [
    'DIU Bus Schedule', 'DIU Transport', 'DIU Bus Route', 'Daffodil University Bus Schedule',
    'DIU Bus Timing', 'DIU Transport Schedule', 'DIU Student Bus', 'DIU Ashulia Bus Route',
    'DIU Uttara Bus', 'DIU Dhanmondi Bus', 'DIU Mirpur Bus', 'Daffodil Smart City Bus',
    'DIU Campus Bus Schedule', 'DIU Bus Time Table', 'Daffodil Transport'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/transport',
  },
  openGraph: {
    title: 'DIU Transport & Bus Schedule | DIU Sync',
    description: 'Find up-to-date DIU student bus schedules, route departure times, and campus transport for Daffodil International University.',
    url: 'https://www.diusync.com/transport',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/transport/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Transport & Bus Schedule',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DIU Transport & Bus Schedule | DIU Sync',
    description: 'Check updated DIU student bus schedules, routes, and timing across Dhaka.',
    images: ['https://www.diusync.com/transport/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
