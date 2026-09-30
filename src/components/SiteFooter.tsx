import { useSiteConfig } from "@/lib/db";
import { VisitorStats } from "@/components/VisitorStats";
import { GraduationCap, Heart, CalendarClock, Contact, Map, Users } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export function SiteFooter({ showVisitorStats = false }: { showVisitorStats?: boolean }) {
  const { config } = useSiteConfig();
  const links = Array.isArray(config.footer.links) ? config.footer.links : [];

  return (
    <footer className="mt-10 sm:mt-20 relative overflow-hidden border-t border-border/50 bg-gradient-to-b from-background to-secondary/20 pb-6 sm:pb-0">
      {/* Decorative subtle glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-primary/5 blur-[120px] rounded-full pointer-events-none" />

      {showVisitorStats && (
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:pt-16 relative z-10">
          <VisitorStats />
        </div>
      )}
      
      <div className="mx-auto hidden sm:flex flex-col md:flex-row justify-center max-w-6xl gap-12 md:gap-32 px-4 py-16 relative z-10">
        
        {/* Brand & Description */}
        <div className="hidden sm:block space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 shadow-sm shrink-0 relative overflow-hidden">
              <Image 
                src={config.branding.logoUrl || "/favicon.ico"} 
                className="h-7 w-7 object-contain" 
                alt="Logo" 
                width={28}
                height={28}
              />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-foreground">{config.branding.siteName || config.footer.heading}</h2>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{config.branding.university}</p>
            </div>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground leading-relaxed">
            {config.footer.description}
          </p>
        </div>
        
        {/* Quick Links */}
        <div className="hidden sm:block space-y-5">
          <h3 className="text-sm font-bold tracking-wider uppercase text-foreground flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Quick Links
          </h3>
          <div className="grid grid-cols-2 gap-3 min-w-[340px]">
            {links.map((link, idx) => {
              const url = link.url || "#";
              return (
                <Link key={idx} href={url} className="group flex items-center gap-3 p-3 rounded-2xl border border-border/50 bg-background/50 hover:bg-primary/5 hover:border-primary/20 transition-all duration-300 shadow-sm hover:shadow-md">
                  <div className="p-2.5 rounded-xl bg-primary/10 text-primary group-hover:scale-110 transition-transform">
                    {url.includes("routine") || url.includes("batches") ? (
                      <CalendarClock className="h-4 w-4" />
                    ) : url.includes("faculty") || url.includes("teacher") ? (
                      <Contact className="h-4 w-4" />
                    ) : url.includes("room") ? (
                      <Map className="h-4 w-4" />
                    ) : (
                      <Users className="h-4 w-4" />
                    )}
                  </div>
                  <span className="text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors">{link.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
      
      <div className="hidden sm:block relative z-10 border-t border-border/40 bg-card px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-foreground/80">
          <p className="text-center sm:text-left font-semibold">
            {config.footer.copyright}
          </p>
          <p className="flex items-center gap-1.5 font-semibold text-foreground/90">
            {config.footer.developedBy ? (
              config.footer.developedBy
            ) : (
              <>
                Developed with <Heart className="h-3.5 w-3.5 text-red-500 fill-red-500" /> by Students
              </>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
