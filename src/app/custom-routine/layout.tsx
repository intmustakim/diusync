import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Custom Routine Builder",
  description: "Build your personalized class routine by combining courses from different sections or batches.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
