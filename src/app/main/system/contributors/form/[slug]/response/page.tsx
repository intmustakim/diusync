"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { useAdminAuth } from "@/lib/auth";

export default function ContributorsFormResponsePage() {
  const { user, isAdmin, role, loading } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/main/system");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
        Checking access...
      </div>
    );
  }

  if (!isAdmin) return <AdminLogin denied uid={user.uid} />;

  return <AdminShell tab="contributors" user={user} role={role!} />;
}
