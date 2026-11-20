"use client";
import { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminShell, isTabKey } from "@/components/admin/AdminShell";
import { useAdminAuth } from "@/lib/auth";

export default function SystemTab({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = use(params);
  const { user, isAdmin, role, loading } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (tab === "ps") {
      router.replace("/main/system/security");
    }
    if (tab === "campaing") {
      router.replace("/main/system/campaign");
    }
  }, [tab, router]);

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
  if (!isTabKey(tab)) return null;

  return <AdminShell tab={tab} user={user} role={role!} />;
}
