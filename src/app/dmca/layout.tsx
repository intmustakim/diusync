import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DMCA & Copyright Policy",
  description: "Read the DMCA & Copyright Policy for DIUSync. Learn about academic fair use principles, intellectual property rights, and our prompt takedown procedure.",
  alternates: {
    canonical: "/dmca",
  },
  openGraph: {
    title: "DMCA & Copyright Policy | DIU Sync",
    description: "Read the DMCA & Copyright Policy for DIUSync. Submit copyright notices and takedown requests directly.",
    url: "https://diusync.com/dmca",
  },
};

export default function DmcaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
