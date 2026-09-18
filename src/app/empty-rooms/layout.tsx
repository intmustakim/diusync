import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find Empty Rooms - DIU Routine | DIUSync",
  description: "Find empty classrooms instantly across Daffodil International University campus.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
