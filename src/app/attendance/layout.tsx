import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Attendance Tracker",
  description: "Track and manage your academic attendance percentage easily.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
