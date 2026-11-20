"use client";
import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageLoader } from "@/components/PageLoader";
import { useSiteConfig } from "@/lib/db";

export default function ExamSingularRedirect({
  params,
}: {
  params: Promise<{ dept: string; batch: string; slug: string[] }>;
}) {
  const router = useRouter();
  const unwrapped = use(params);
  const { config, loading } = useSiteConfig();
  const isExamEnabled = Boolean(config?.examMode?.enabled);

  useEffect(() => {
    if (!loading) {
      const slugPath = unwrapped.slug.map((s) => s.toLowerCase()).join("/");
      if (isExamEnabled) {
        router.replace(`/exams/${unwrapped.dept}/${unwrapped.batch}/${slugPath}`);
      } else {
        router.replace(`/routine/${unwrapped.dept}/${unwrapped.batch}/${slugPath}`);
      }
    }
  }, [router, unwrapped, isExamEnabled, loading]);

  return <PageLoader />;
}
