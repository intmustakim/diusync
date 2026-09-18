import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Menu & Tools - DIUSync | DIU Routine",
  description: "Explore DIUSync notes, faculty information, academic tools, and everything else in your class routine dashboard.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
