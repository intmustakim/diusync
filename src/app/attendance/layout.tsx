import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Attendance Tracker & Calculator | DIU Sync',
  description: 'Track your class attendance percentage, calculate needed attendances, and avoid exam eligibility shortfalls at Daffodil International University (DIU).',
  keywords: [
    'DIU Attendance Calculator', 'DIU Class Attendance', 'DIU Attendance Tracker',
    'DIU 70% Attendance', 'Daffodil University Attendance', 'DIU Exam Eligibility Attendance',
    'DIU Bunk Calculator', 'DIU Attendance Percentage'
  ],
  alternates: {
    canonical: 'https://www.diusync.com/attendance',
  },
  openGraph: {
    title: 'Attendance Tracker & Calculator | DIU Sync',
    description: 'Track your attendance percentage and maintain exam eligibility at Daffodil International University.',
    url: 'https://www.diusync.com/attendance',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://www.diusync.com/attendance/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Attendance Tracker & Eligibility Calculator',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Attendance Tracker & Calculator | DIU Sync',
    description: 'Track your attendance and stay eligible for DIU exams.',
    images: ['https://www.diusync.com/attendance/opengraph-image'],
  }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
