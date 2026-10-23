import { useSiteConfig } from "@/lib/db";
import { VisitorStats } from "@/components/VisitorStats";
import { FooterIcon } from "@/components/FooterIcon";
import { DEFAULT_FOOTER_SECTIONS } from "@/lib/defaults";
import { Heart } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export function SiteFooter({ showVisitorStats = false }: { showVisitorStats?: boolean }) {
  const { config } = useSiteConfig();

  // Dynamic sections from admin configuration, fallback to default sections
  const rawSections = (config.footer?.sections && config.footer.sections.length > 0)
    ? config.footer.sections
    : DEFAULT_FOOTER_SECTIONS;

  // Normalize legacy anchor links to real dedicated routes
  const sections = rawSections.map((sec) => ({
    ...sec,
    links: sec.links.map((link) => {
      let url = link.url;
      if (url === "/about#cookies") url = "/cookies";
      if (url === "/about#dmca") url = "/dmca";
      return { ...link, url };
    }),
  }));

  return (
    <footer className="mt-12 sm:mt-20 relative w-full border-t border-dashed border-border/80 dark:border-white/10 bg-background/50 dark:bg-background overflow-hidden">
      {/* Inverted SVG Dashed Grid Background (Mirrored from hero) */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
        {/* 100px x 100px SVG Dashed Grid with Radial Fade Mask from bottom upwards */}
        <svg
          className="absolute inset-0 h-full w-full stroke-neutral-900/[0.08] dark:stroke-white/[0.12] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_100%,#000_20%,transparent_90%)]"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="footer-dashed-grid"
              width="100"
              height="100"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 100 0 L 0 0 0 100"
                fill="none"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#footer-dashed-grid)" />
        </svg>
      </div>

      {/* Optional Visitor Stats at top */}
      {showVisitorStats && (
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-4 relative z-10">
          <VisitorStats />
        </div>
      )}

      {/* Responsive Grid: 2 columns on mobile (matches screenshot 2x2 grid), 1 row on desktop */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-14 pb-28 sm:pb-16 relative z-10">
        <div
          className={`grid grid-cols-2 md:grid-cols-3 ${
            sections.length <= 3 ? "lg:grid-cols-4" : "lg:grid-cols-5"
          } gap-x-6 sm:gap-x-8 lg:gap-6 xl:gap-8 gap-y-8 sm:gap-y-10 lg:gap-y-0 items-start`}
        >
          {/* Brand & Platform Info Column (Hidden on mobile, visible on tablet & desktop) */}
          <div className="hidden sm:block space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 shadow-xs shrink-0 relative overflow-hidden">
                <Image 
                  src={config.branding.logoUrl || "/favicon.ico"} 
                  className="h-5 w-5 object-contain" 
                  alt={config.branding.siteName || "Logo"} 
                  width={20}
                  height={20}
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold tracking-tight text-foreground font-sans leading-tight truncate">
                  {config.branding.siteName || "DIU Sync"}
                </h2>
                <p className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                  {config.branding.university || "DAFFODIL INTERNATIONAL UNIVERSITY"}
                </p>
              </div>
            </div>

            <p className="text-[11px] sm:text-xs text-muted-foreground/80 leading-relaxed max-w-[240px]">
              {config.footer.description || "Official class routine portal for every department of DIU."}
            </p>

            <div className="pt-0.5">
              <span className="inline-block px-2 py-0.5 bg-red-500/10 text-red-500 dark:text-red-400 text-[9px] font-bold uppercase tracking-wider rounded border border-red-500/20">
                UNOFFICIAL PLATFORM
              </span>
            </div>

            <div className="pt-0.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-blue-500 dark:text-blue-400 shadow-xs backdrop-blur max-w-full">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
                </span>
                <span className="truncate">ALGORITHMIC ENGINE · DETERMINISTIC CORE V3.0</span>
              </span>
            </div>
          </div>

          {/* All Link Sections: On mobile, each takes 1 of the 2 columns (perfect 2x2 grid matching screenshot) */}
          {sections.map((section, idx) => (
            <div key={section.id || section.title || idx} className="space-y-3">
              <h3 className="text-xs font-bold tracking-[0.14em] uppercase text-foreground/90 dark:text-white select-none">
                {section.title}
              </h3>
              <ul className="space-y-2.5">
                {section.links.map((link, lIdx) => (
                  <li key={link.id || link.label || lIdx}>
                    <Link
                      href={link.url}
                      target={link.url.startsWith("http") ? "_blank" : undefined}
                      rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="group inline-flex items-center gap-2 text-xs sm:text-[13px] text-muted-foreground/85 dark:text-neutral-400 hover:text-foreground dark:hover:text-neutral-100 transition-colors duration-200"
                    >
                      <FooterIcon
                        name={link.icon}
                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70 dark:text-neutral-400 group-hover:text-primary transition-colors duration-200"
                      />
                      <span className="truncate group-hover:underline underline-offset-4 decoration-border/80">
                        {link.label}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom subtle divider & copyright credits (Hidden on mobile, visible on tablet & desktop) */}
        <div className="hidden sm:flex mt-10 sm:mt-12 pt-6 border-t border-dashed border-border/60 dark:border-white/10 flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground/80">
          <p className="text-center sm:text-left font-normal leading-relaxed">
            {config.footer.copyright || "© Built for the students of DIU. Not officially affiliated with Daffodil International University."}
          </p>
          <div className="flex items-center gap-1.5 shrink-0 text-muted-foreground/90 font-medium">
            {config.footer.developedBy ? (
              <span>{config.footer.developedBy}</span>
            ) : (
              <span className="flex items-center gap-1">
                Developed with <Heart className="h-3.5 w-3.5 text-red-500 fill-red-500 inline mx-0.5" /> by Students
              </span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
