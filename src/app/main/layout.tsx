import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin System | DIU Sync",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function MainSystemLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

