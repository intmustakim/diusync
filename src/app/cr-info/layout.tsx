import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CR Information | DIU Sync',
  description: 'Find contact information for Class Representatives (CR) across all departments at DIU.',
  openGraph: {
    title: 'CR Information | DIU Sync',
    description: 'Find contact information for Class Representatives (CR) across all departments at DIU.',
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
