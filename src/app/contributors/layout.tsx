import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contributors | DIU Sync',
  description: 'Meet the contributors and developers of DIU Sync.',
  alternates: {
    canonical: 'https://www.diusync.com/contributor',
  },
  robots: {
    index: false,
    follow: true,
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
