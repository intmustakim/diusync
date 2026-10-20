"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./SiteHeader";

export function GlobalHeader() {
  const pathname = usePathname();
  
  // Do not show header on admin panels
  if (pathname?.startsWith("/main") || pathname?.startsWith("/control-room")) {
    return null;
  }
  
  // On /community, show header on desktop mode
  if (pathname?.startsWith("/community")) {
    return (
      <div className="hidden md:block">
        <SiteHeader />
      </div>
    );
  }
  
  return <SiteHeader />;
}
