import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Routine Matcher",
  description: "Find common free times across multiple sections or teachers for group study or meetings at DIU.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
