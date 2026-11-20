import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security Redirect | DIU Sync",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

