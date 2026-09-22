import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blood Donors Directory",
  description: "Connect with voluntary blood donors across the DIU campus.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
