import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Note Editor | DIU Sync",
  description: "Personal note editor for DIU Sync.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
