"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageLoader } from "@/components/PageLoader";

export default function RoutineIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/routine/my-routine");
  }, [router]);

  return <PageLoader />;
}
