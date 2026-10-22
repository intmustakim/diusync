import { redirect } from "next/navigation";

export default async function QuestionParamRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const queryString = sp && Object.keys(sp).length > 0 
    ? `?${new URLSearchParams(sp as any).toString()}` 
    : "";
  redirect(`/questionbank/${id}${queryString}`);
}
