import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Academic Portal | DIU Sync',
  description: 'View DIU academic announcements, exams, and assignment deadlines.',
  openGraph: {
    title: 'Academic Portal | DIU Sync',
    description: 'View DIU academic announcements, exams, and assignment deadlines.',
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
