import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { useSiteConfig } from "@/lib/db";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  const { config } = useSiteConfig();

  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl shadow-sm transition-all duration-300">
      {config.announcement ? (
        <div className="bg-primary px-4 py-1.5 text-center text-[11px] font-bold tracking-wider text-primary-foreground uppercase shadow-sm">
          {config.announcement}
        </div>
      ) : null}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="group flex items-center gap-3 transition-transform hover:scale-[1.02]">
          <img
            suppressHydrationWarning
            src={config.branding.logoUrl || "/favicon.ico"}
            alt={`${config.branding.university} logo`}
            className="h-10 w-10 object-contain drop-shadow-sm transition-transform duration-300 group-hover:rotate-[-5deg]"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
            }}
          />
          <span className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
              {config.branding.siteName}
            </span>
            <span className="block text-[11px] font-semibold tracking-wide text-muted-foreground uppercase opacity-80">
              {config.branding.department}
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-4">
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
