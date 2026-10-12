import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Batch List & Department Routines | DIU Sync',
  description: 'Browse class routines by batch and section for all departments (CSE, SWE, EEE, BBA, English, etc.) at Daffodil International University (DIU).',
  keywords: [
    'DIU Batch Routine', 'DIU Batch List', 'DIU Department Routine', 'DIU Section Routine',
    'DIU CSE Batch Routine', 'DIU SWE Batch Routine', 'DIU EEE Routine', 'DIU Class Schedule by Batch',
    'Daffodil University Batch Schedule', 'DIU Routine Search', 'DIU Semester Routine'
  ],
  alternates: {
    canonical: 'https://diusync.com/batches',
  },
  openGraph: {
    title: 'Batch List & Department Routines | DIU Sync',
    description: 'Browse class routines by batch and section for all departments at Daffodil International University.',
    url: 'https://diusync.com/batches',
    siteName: 'DIU Sync',
    images: ['https://diusync.com/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Batch List & Department Routines | DIU Sync',
    description: 'Browse class routines by batch and section for all departments at DIU.',
    images: ['https://diusync.com/logo.png'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
