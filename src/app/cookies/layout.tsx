import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy | DIU Sync",
  description: "Learn how DIUSync uses cookies and HTML5 LocalStorage to remember your batch, theme, and routine preferences without tracking your personal identity.",
  keywords: [
    "DIUSync Cookies", "DIU Sync Cookie Policy", "DIUSync Preferences", "DIU Cookie Usage"
  ],
  alternates: {
    canonical: "https://www.diusync.com/cookies",
  },
  openGraph: {
    title: "Cookie Policy | DIU Sync",
    description: "Read our comprehensive Cookie Policy explaining local preferences and cookies on DIUSync.",
    url: "https://www.diusync.com/cookies",
    siteName: "DIU Sync",
    images: [
      {
        url: "https://www.diusync.com/cookies/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Sync Cookie Policy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cookie Policy | DIU Sync",
    description: "Read the Cookie Policy for DIUSync.",
    images: ["https://www.diusync.com/cookies/opengraph-image"],
  },
};

export default function CookiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
