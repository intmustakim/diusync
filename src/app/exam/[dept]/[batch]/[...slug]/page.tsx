"use client";
import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageLoader } from "@/components/PageLoader";

export default function ExamSingularRedirect({
  params,
}: {
  params: Promise<{ dept: string; batch: string; slug: string[] }>;
}) {
  const router = useRouter();
  const unwrapped = use(params);

  useEffect(() => {
    const slugPath = unwrapped.slug.map((s) => s.toLowerCase()).join("/");
    router.replace(`/exams/${unwrapped.dept}/${unwrapped.batch}/${slugPath}`);
  }, [router, unwrapped]);

  return <PageLoader />;
}
