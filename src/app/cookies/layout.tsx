import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy | DIU Sync",
  description: "Learn how DIUSync uses cookies and HTML5 LocalStorage to remember your batch, theme, and routine preferences without tracking your personal identity.",
  keywords: [
    "DIUSync Cookies", "DIU Sync Cookie Policy", "DIUSync Preferences", "DIU Cookie Usage"
  ],
  alternates: {
    canonical: "https://diusync.com/cookies",
  },
  openGraph: {
    title: "Cookie Policy | DIU Sync",
    description: "Read our comprehensive Cookie Policy explaining local preferences and cookies on DIUSync.",
    url: "https://diusync.com/cookies",
    siteName: "DIU Sync",
    images: ["https://diusync.com/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cookie Policy | DIU Sync",
    description: "Read the Cookie Policy for DIUSync.",
    images: ["https://diusync.com/opengraph-image"],
  },
};

export default function CookiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
