"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Home from "../page";
import { useSiteConfig } from "@/lib/db";
import { PageLoader } from "@/components/PageLoader";

export default function ExamsPage() {
  const router = useRouter();
  const { config, loading } = useSiteConfig();
  const isExamEnabled = Boolean(config?.examMode?.enabled);

  useEffect(() => {
    if (!loading && !isExamEnabled) {
      router.replace("/");
    }
  }, [loading, isExamEnabled, router]);

  if (!loading && !isExamEnabled) {
    return <PageLoader />;
  }

  return <Home initialTab="exam" />;
}
