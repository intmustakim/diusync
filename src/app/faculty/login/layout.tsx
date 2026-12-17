import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Faculty Portal Login | DIU Sync',
  description: 'Secure login portal for Daffodil International University (DIU) faculty members to manage schedules, counselling hours, and routine updates.',
  keywords: [
    'DIU Faculty Login', 'DIU Teacher Login', 'Daffodil University Faculty Login',
    'DIU Routine Manager Login', 'DIU Faculty Portal'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/faculty/login',
  },
  openGraph: {
    title: 'Faculty Portal Login | DIU Sync',
    description: 'Secure login portal for DIU faculty members.',
    url: 'https://www.diusync.com/faculty/login',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/faculty/login/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Faculty Portal Login',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Faculty Portal Login | DIU Sync',
    description: 'Secure login portal for DIU faculty members.',
    images: ['https://www.diusync.com/faculty/login/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
