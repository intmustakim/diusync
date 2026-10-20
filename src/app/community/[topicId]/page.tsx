import { use } from "react";
import { Metadata } from "next";
import { CommunityClientView } from "@/components/community/CommunityClientView";
import { DEFAULT_TOPICS } from "@/lib/community-types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topicId: string }>;
}): Promise<Metadata> {
  const { topicId } = await params;
  const topic = DEFAULT_TOPICS.find((t) => t.id === topicId);
  const topicName = topic ? topic.title : topicId;

  return {
    title: `${topicName} - DIU Sync Community`,
    description: topic?.description || "Join the real-time DIU Sync community channel.",
  };
}

export default function TopicPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = use(params);

  return <CommunityClientView initialTopicId={topicId} />;
}
