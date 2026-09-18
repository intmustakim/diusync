import { useSiteConfig } from "@/lib/db";
import { VisitorStats } from "@/components/VisitorStats";
import { GraduationCap, Heart } from "lucide-react";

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
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 shadow-sm shrink-0">
              <img suppressHydrationWarning src={config.branding.logoUrl || "/favicon.ico"} className="h-7 w-7 object-contain" alt="Logo" 
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
                }}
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
          <div className="hidden sm:block pt-2">
            <span className="inline-block px-3 py-1 bg-destructive/10 text-destructive text-[10px] font-bold uppercase tracking-wider rounded border border-destructive/20">
              Unofficial Platform
            </span>
          </div>
          
          <div className="hidden sm:block pt-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-primary shadow-sm backdrop-blur transition-colors hover:bg-primary/10">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
              </span>
              Algorithmic Engine · Deterministic Core v3.0
            </span>
          </div>
        </div>
        
        {/* Quick Links */}
        <div className="hidden sm:block space-y-4">
          <h3 className="text-sm font-bold tracking-wider uppercase text-foreground">Quick Links</h3>
          <ul className="space-y-3 text-sm">
            <li>
              <a href="/batches" className="text-muted-foreground transition-colors hover:text-primary hover:translate-x-1 inline-block duration-200">
                Class Routine
              </a>
            </li>
            <li>
              <a href="/about" className="text-muted-foreground transition-colors hover:text-primary hover:translate-x-1 inline-block duration-200">
                About &amp; Developers
              </a>
            </li>
            <li>
              <a href="/faculty" className="text-muted-foreground transition-colors hover:text-primary hover:translate-x-1 inline-block duration-200">
                Faculty Information
              </a>
            </li>
            <li>
              <a href="/empty-rooms" className="text-muted-foreground transition-colors hover:text-primary hover:translate-x-1 inline-block duration-200">
                Empty Rooms
              </a>
            </li>
          </ul>
        </div>
      </div>
      
      <div className="hidden sm:block relative z-10 border-t border-border/40 bg-card px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p className="text-center sm:text-left font-medium">
            {config.footer.copyright}
          </p>
          <p className="flex items-center gap-1.5 opacity-90 font-medium">
            Developed with <Heart className="h-3.5 w-3.5 text-red-500 fill-red-500" /> by Students
          </p>
        </div>
      </div>
    </footer>
  );
}
