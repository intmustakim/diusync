import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Routine',
  description: 'View your personalized DIU class schedule and routine seamlessly.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
