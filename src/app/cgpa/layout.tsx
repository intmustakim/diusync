import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CGPA Calculator | DIU Sync',
  description: 'Calculate your Semester Grade Point Average (SGPA) and Cumulative Grade Point Average (CGPA) for DIU grading system.',
  keywords: ['DIU Sync', 'DIU', 'Daffodil International University', 'CGPA Calculator | DIU Sync'],
  openGraph: {
    title: 'CGPA Calculator | DIU Sync',
    description: 'Calculate your Semester Grade Point Average (SGPA) and Cumulative Grade Point Average (CGPA) for DIU grading system.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CGPA Calculator | DIU Sync',
    description: 'Calculate your Semester Grade Point Average (SGPA) and Cumulative Grade Point Average (CGPA) for DIU grading system.',
    images: ['https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
