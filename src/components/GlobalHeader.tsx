"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./SiteHeader";
import { MenuSheet } from "./MenuSheet";

export function GlobalHeader() {
  const pathname = usePathname();
  
  // Do not show header on admin panels
  if (pathname?.startsWith("/main") || pathname?.startsWith("/control-room")) {
    return null;
  }
  
  return <SiteHeader />;
}
