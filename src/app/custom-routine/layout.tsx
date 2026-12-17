import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Custom Routine Builder | DIU Sync',
  description: 'Create and customize a merged class routine for retake courses, improvement courses, and cross-batch classes at Daffodil International University (DIU).',
  keywords: [
    'DIU Custom Routine', 'DIU Retake Routine', 'DIU Combined Routine', 'DIU Routine Builder',
    'DIU Cross Batch Routine', 'Daffodil University Custom Schedule'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/custom-routine',
  },
  openGraph: {
    title: 'Custom Routine Builder | DIU Sync',
    description: 'Build a personalized schedule for retake, improvement, and overlapping classes at DIU.',
    url: 'https://www.diusync.com/custom-routine',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/custom-routine/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Custom Routine Builder',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Custom Routine Builder | DIU Sync',
    description: 'Build a personalized class routine for retake and cross-batch courses at DIU.',
    images: ['https://www.diusync.com/custom-routine/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
