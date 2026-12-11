"use client";

import { useParams } from "next/navigation";
import Home from "@/app/page";

export default function DepartmentExamsPage() {
  const params = useParams<{ dept?: string }>();
  const dept = typeof params?.dept === "string" ? decodeURIComponent(params.dept) : "";
  return <Home initialTab="exam" initialDept={dept} />;
}
