"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useGlobalLiveVersionIds } from "@/lib/db";
import { BellRing } from "lucide-react";

export function VersionNotifier() {
  const { versionIds, loading } = useGlobalLiveVersionIds();
  const [hasNotified, setHasNotified] = useState(false);

  useEffect(() => {
    if (loading || hasNotified || versionIds.length === 0) return;

    const currentHash = [...versionIds].sort().join(",");
    const lastSeen = localStorage.getItem("diu_routine_last_seen_versions");

    if (lastSeen && lastSeen !== currentHash) {
      toast("Routine Updated!", {
        description: "The university has published a new version of the routine.",
        icon: <BellRing className="h-4 w-4 text-primary" />,
        duration: 8000,
      });
    }

    if (lastSeen !== currentHash) {
      localStorage.setItem("diu_routine_last_seen_versions", currentHash);
    }
    
    setHasNotified(true);
  }, [versionIds, loading, hasNotified]);

  return null;
}
