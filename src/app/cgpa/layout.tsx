import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CGPA & SGPA Calculator | DIU Sync',
  description: 'Accurately calculate your Semester Grade Point Average (SGPA) and Cumulative GPA (CGPA) according to the official Daffodil International University (DIU) grading system.',
  keywords: [
    'DIU CGPA Calculator', 'DIU SGPA Calculator', 'DIU Grading System',
    'Calculate DIU CGPA', 'Daffodil University CGPA', 'DIU Grade Points',
    'DIU GPA Calculator', 'DIU Semester GPA', 'DIU Grade Scale'
  ],
  alternates: {
    canonical: 'https://diusync.com/cgpa',
  },
  openGraph: {
    title: 'CGPA & SGPA Calculator | DIU Sync',
    description: 'Calculate your SGPA and Cumulative CGPA according to the official DIU grading scale.',
    url: 'https://diusync.com/cgpa',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CGPA & SGPA Calculator | DIU Sync',
    description: 'Calculate your SGPA and CGPA according to the official DIU grading policy.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
