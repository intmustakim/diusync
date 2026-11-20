import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Control Room | DIU Sync",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function ControlRoomLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

