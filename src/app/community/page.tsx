import { Metadata } from "next";
import { CommunityClientView } from "@/components/community/CommunityClientView";

export const metadata: Metadata = {
  title: "DIU Sync Community - Topics & Forums",
  description: "Official real-time community forum for Daffodil International University students and faculty.",
};

export default function CommunityPage() {
  return <CommunityClientView initialTopicId={null} />;
}
