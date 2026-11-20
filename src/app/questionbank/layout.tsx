import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'DIU Question Bank | Past Exam Papers, Midterms & Finals | DIU Sync',
  description: 'Search and download past midterm, final, and quiz question papers across all 14 departments at Daffodil International University (DIU). Free PDF archives and solved questions.',
  keywords: [
    'DIU Question Bank', 'DIU past questions', 'DIU exam questions', 'DIU midterm questions',
    'DIU final questions', 'Daffodil University question paper', 'DIU SWE questions', 'DIU CSE questions',
    'DIU EEE questions', 'DIU BBA questions', 'DIU previous year question paper', 'DIU quiz questions',
    'DIU question paper download', 'DIU question bank archive', 'DIU academic papers', 'OurDIU Question Bank',
    'DIU question paper PDF', 'DIU course exam questions', 'Daffodil International University Question Bank'
  ],
  alternates: {
    canonical: 'https://diusync.com/questionbank',
  },
  openGraph: {
    title: 'DIU Question Bank | Past Exam Papers & Finals | DIU Sync',
    description: 'Explore 2,700+ past quiz, midterm, and final question papers across 14 DIU departments. Fast, searchable, and free PDF downloads.',
    url: 'https://diusync.com/questionbank',
    siteName: 'DIU Sync',
    images: [
      {
        url: 'https://diusync.com/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'DIU Question Bank - DIUSync',
      },
      {
        url: 'https://diusync.com/logo.png',
        width: 1200,
        height: 630,
        alt: 'DIU Question Bank - DIUSync',
      }
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DIU Question Bank | Past Exam Papers & Finals | DIU Sync',
    description: 'Search and download 2,700+ past question papers for Daffodil International University.',
    images: ['https://diusync.com/opengraph-image'],
  },
};

export default function QuestionBankLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'DIU Question Bank',
            description: 'Archive of past quiz, midterm, and final examination question papers for Daffodil International University.',
            url: 'https://diusync.com/questionbank',
            provider: {
              '@type': 'Organization',
              name: 'DIU Sync',
              url: 'https://diusync.com',
            },
          }),
        }}
      />
      {children}
    </>
  );
}
