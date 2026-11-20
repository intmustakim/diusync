import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Offline Mode | DIU Sync",
  description: "You are currently offline. Access cached DIU class routines and recently visited study materials.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflineLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

