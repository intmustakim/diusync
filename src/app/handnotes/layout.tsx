import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DIU Hand Notes & Lecture Sheets | Free Study Materials | DIU Sync",
  description:
    "Browse and read verified handwritten lecture notes, exam preparation sheets, lab reports, and course summaries shared by Daffodil International University (DIU) students. Free PDF viewer and commute audio revision.",
  keywords: [
    "DIU Hand Notes", "DIU Lecture Notes", "DIU Study Material", "DIU Exam Preparation Notes",
    "Daffodil University Notes", "DIU CSE Notes", "DIU SWE Notes", "DIU EEE Notes", "DIU BBA Notes",
    "DIU Handwritten Notes", "DIU PDF Notes", "DIU Lab Solutions", "DIU Class Notes"
  ],
  alternates: {
    canonical: "https://www.diusync.com/handnotes",
  },
  openGraph: {
    title: "DIU Hand Notes & Lecture Sheets | DIU Sync",
    description:
      "Browse verified handwritten lecture notes, exam prep sheets, and lab solutions shared by Daffodil International University students.",
    url: "https://www.diusync.com/handnotes",
    siteName: "DIU Sync",
    images: [
      {
        url: "https://www.diusync.com/handnotes/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Hand Notes - DIUSync",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DIU Hand Notes & Lecture Sheets | DIU Sync",
    description: "Browse handwritten lecture notes and study sheets shared by DIU students.",
    images: ["https://www.diusync.com/handnotes/opengraph-image"],
  },
};

export default function HandNotesLayout({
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
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "DIU Hand Notes & Study Materials",
            "description": "Student-contributed lecture notes, exam sheets, and study materials for Daffodil International University.",
            "url": "https://www.diusync.com/handnotes",
            "provider": {
              "@type": "EducationalOrganization",
              "name": "Daffodil International University",
              "alternateName": "DIU",
              "url": "https://daffodilvarsity.edu.bd"
            }
          })
        }}
      />
      {children}
    </>
  );
}
