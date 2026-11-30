import type { Metadata } from "next";
import { AdminPwaPrompt } from "@/components/admin/AdminPwaPrompt";

export const metadata: Metadata = {
  title: {
    default: "DIUSync Admin Console",
    template: "%s | DIUSync Admin",
  },
  description: "DIUSync Central Administration, Page Permissions, and Campus System Management",
  manifest: "/admin-manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DIU Admin",
  },
};

export default function SystemLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AdminPwaPrompt />
      {children}
    </>
  );
}
