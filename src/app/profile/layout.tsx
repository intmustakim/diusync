import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profile | DIU Sync',
  description: 'Manage your DIU Sync student or CR profile.',
  openGraph: {
    title: 'Profile | DIU Sync',
    description: 'Manage your DIU Sync student or CR profile.',
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
