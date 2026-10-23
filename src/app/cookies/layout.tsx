import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "Read the Cookie Policy for DIUSync. Learn about strictly necessary cookies, localStorage preferences, Google AdSense advertising cookies, and how to control your tracking settings.",
  alternates: {
    canonical: "/cookies",
  },
  openGraph: {
    title: "Cookie Policy | DIU Sync",
    description: "Read our comprehensive Cookie Policy explaining local preferences and third-party advertising cookies on DIUSync.",
    url: "https://diusync.com/cookies",
  },
};

export default function CookiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
