import { redirect } from "next/navigation";

export default async function QuestionCopyRedirect({
  params,
}: {
  params: Promise<{ id: string; copy: string }>;
}) {
  const { id, copy } = await params;
  redirect(`/questionbank/${id}/${copy}`);
}
