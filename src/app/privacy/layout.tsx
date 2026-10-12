import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | DIU Sync',
  description: 'Read the DIU Sync Privacy Policy to understand how student preferences, local storage, routine caching, and personal data are safeguarded with full privacy.',
  keywords: [
    'DIU Sync Privacy Policy', 'DIUSync Terms', 'DIU Data Privacy',
    'Daffodil International University Student Privacy', 'DIUSync Security',
    'DIU Routine Privacy', 'DIU Sync Policies'
  ],
  alternates: {
    canonical: 'https://diusync.com/privacy',
  },
  openGraph: {
    title: 'Privacy Policy | DIU Sync',
    description: 'Learn how DIU Sync protects student privacy, routine preferences, and data security for Daffodil International University.',
    url: 'https://diusync.com/privacy',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://diusync.com/logo.png',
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
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
