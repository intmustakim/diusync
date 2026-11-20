import { redirect } from "next/navigation";

export default async function BatchExamsIndex({
  params,
}: {
  params: Promise<{ dept: string; batch: string }>;
}) {
  const { dept, batch } = await params;
  redirect(`/exams/${dept}/${batch}/all`);
}

