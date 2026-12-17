import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | DIU Sync',
  description: 'At DIUSync, we believe in privacy by design. We do not require accounts to view class routines, we do not sell personal data, and your schedule preferences remain on your device.',
  keywords: [
    'DIUSync Privacy', 'DIU Sync Privacy Policy', 'DIU Student Data Security', 'Daffodil University Portal Privacy'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/privacy',
  },
  openGraph: {
    title: 'Privacy Policy | DIU Sync',
    description: 'Learn how DIU Sync protects student privacy, routine preferences, and data security for Daffodil International University.',
    url: 'https://www.diusync.com/privacy',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/privacy/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Sync Privacy Policy',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy | DIU Sync',
    description: 'Learn how DIU Sync protects student privacy and data security.',
    images: ['https://www.diusync.com/privacy/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
