import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Menu | DIU Sync',
  description: 'Navigate through all the features and tools available in DIU Sync.',
  openGraph: {
    title: 'Menu | DIU Sync',
    description: 'Navigate through all the features and tools available in DIU Sync.',
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
