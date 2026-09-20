import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Empty Rooms",
  description: "Find available and empty classrooms instantly across Daffodil International University (DIU) campus.",
};

export default function EmptyRoomsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
