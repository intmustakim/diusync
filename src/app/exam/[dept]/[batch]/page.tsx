import { redirect } from "next/navigation";

export default async function BatchExamIndex({
  params,
}: {
  params: Promise<{ dept: string; batch: string }>;
}) {
  const { dept, batch } = await params;
  redirect(`/exams/${dept}/${batch}/all`);
}

