"use client";

import { usePathname } from "next/navigation";
import { useTrackPublicOnline } from "@/lib/analytics";

export function PublicPresenceTracker() {
  const pathname = usePathname();
  useTrackPublicOnline(pathname);
  return null;
}
