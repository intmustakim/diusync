import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Batch List | DIU Sync',
  description: 'Browse class routines by batch and section for all departments at DIU.',
  openGraph: {
    title: 'Batch List | DIU Sync',
    description: 'Browse class routines by batch and section for all departments at DIU.',
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
