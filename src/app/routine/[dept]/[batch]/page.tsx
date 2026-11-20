import { redirect } from "next/navigation";

export default async function BatchRoutineIndex({
  params,
}: {
  params: Promise<{ dept: string; batch: string }>;
}) {
  const { dept, batch } = await params;
  redirect(`/routine/${dept}/${batch}/all`);
}

