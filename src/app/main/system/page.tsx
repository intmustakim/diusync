"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { useAdminAuth } from "@/lib/auth";

export default function SystemLogin() {
  const { user, isAdmin, loading } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user && isAdmin) {
      router.replace("/main/system/dashboard");
    }
  }, [loading, user, isAdmin, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
        Checking access...
      </div>
    );
  }

  if (user && !isAdmin) return <AdminLogin denied uid={user.uid} />;

  return <AdminLogin />;
}
