import { useSiteConfig } from "@/lib/db";
import { VisitorStats } from "@/components/VisitorStats";
import { GraduationCap, Heart, CalendarClock, Contact, Map, Users } from "lucide-react";
import { AnimatedIcon } from "@/components/AnimatedIcon";
import calendarAnim from "react-useanimations/lib/calendar";
import exploreAnim from "react-useanimations/lib/explore";
import heartAnim from "react-useanimations/lib/heart";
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
        <div className="hidden sm:block space-y-5">
          <h3 className="text-sm font-bold tracking-wider uppercase text-foreground flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Quick Links
          </h3>
          <div className="grid grid-cols-2 gap-3 min-w-[340px]">
            <Link href="/batches" className="group flex items-center gap-3 p-3 rounded-2xl border border-border/50 bg-background/50 hover:bg-primary/5 hover:border-primary/20 transition-all duration-300 shadow-sm hover:shadow-md">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <AnimatedIcon lottieAnimation={calendarAnim} lucideIcon={CalendarClock} size={20} className="text-current group-hover:scale-110 transition-transform" />
              </div>
              <span className="text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors">Routine</span>
            </Link>
            <Link href="/faculty" className="group flex items-center gap-3 p-3 rounded-2xl border border-border/50 bg-background/50 hover:bg-blue-500/5 hover:border-blue-500/20 transition-all duration-300 shadow-sm hover:shadow-md">
              <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                <AnimatedIcon lucideIcon={Contact} size={20} className="text-current group-hover:scale-110 transition-transform" />
              </div>
              <span className="text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors">Faculty</span>
            </Link>
            <Link href="/empty-rooms" className="group flex items-center gap-3 p-3 rounded-2xl border border-border/50 bg-background/50 hover:bg-orange-500/5 hover:border-orange-500/20 transition-all duration-300 shadow-sm hover:shadow-md">
              <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-500">
                <AnimatedIcon lottieAnimation={exploreAnim} lucideIcon={Map} size={20} className="text-current group-hover:scale-110 transition-transform" />
              </div>
              <span className="text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors">Rooms</span>
            </Link>
            <Link href="/about" className="group flex items-center gap-3 p-3 rounded-2xl border border-border/50 bg-background/50 hover:bg-purple-500/5 hover:border-purple-500/20 transition-all duration-300 shadow-sm hover:shadow-md">
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500">
                <AnimatedIcon lucideIcon={Users} size={20} className="text-current group-hover:scale-110 transition-transform" />
              </div>
              <span className="text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors">About</span>
            </Link>
          </div>
        </div>
      </div>
      
      <div className="hidden sm:block relative z-10 border-t border-border/40 bg-card px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-foreground/80">
          <p className="text-center sm:text-left font-semibold">
            {config.footer.copyright}
          </p>
          <div className="flex items-center justify-center sm:justify-start gap-1.5 font-semibold text-foreground/90">
            {config.footer.developedBy ? (
              config.footer.developedBy
            ) : (
              <>
                Developed with <AnimatedIcon lottieAnimation={heartAnim} lucideIcon={Heart} size={14} className="text-red-500 mx-1" /> by Students
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
