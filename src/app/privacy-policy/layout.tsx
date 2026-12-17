import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | DIU Sync',
  description: 'Read the privacy policy of DIU Sync.',
  alternates: {
    canonical: 'https://www.diusync.com/privacy',
  },
  robots: {
    index: false,
    follow: true,
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
