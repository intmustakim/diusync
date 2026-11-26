import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cover Page Studio - DIU Assignment & Lab Report Generator",
  description:
    "Generate official Daffodil International University (DIU) assignment, lab report, and project cover pages in seconds. Export to Word (DOCX), PDF, JPG, and 1-click A4 Print.",
  keywords: [
    "DIU Cover Page",
    "DIU Assignment Cover Page",
    "DIU Lab Report Cover Page",
    "DIU Project Cover Page",
    "Daffodil International University Cover Page Generator",
    "DIU Word Cover Page",
    "DIU PDF Cover Page",
  ],
  openGraph: {
    title: "DIU Cover Page Studio | DIUSync",
    description: "Generate standard, ready-to-print DIU assignment & lab report cover pages with 1-click PDF, Word (DOCX), and Print export.",
    type: "website",
    url: "https://diusync.com/coverpage",
  },
};

export default function CoverPageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
