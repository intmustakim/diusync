"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./SiteHeader";

export function GlobalHeader() {
  const pathname = usePathname();
  
  // Do not show header on admin panels or full-screen community chat
  if (pathname?.startsWith("/main") || pathname?.startsWith("/control-room") || pathname?.startsWith("/community")) {
    return null;
  }
  
  return <SiteHeader />;
}
