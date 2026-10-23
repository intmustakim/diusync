import Link from "next/link";
import { Tag, ExternalLink, Megaphone, Sparkles } from "lucide-react";
import type { SiteConfig } from "@/lib/types";
import { usePreferences } from "@/lib/preferences";

export function PromotionSection({ promotion }: { promotion: Required<SiteConfig>["promotion"] }) {
  const { minimalMode } = usePreferences();
  
  if (!promotion || !promotion.enabled || minimalMode) return null;

  const isFacebook =
    Boolean(promotion.buttonLink?.includes("facebook.com")) ||
    Boolean(promotion.buttonText?.toLowerCase().includes("facebook"));

  return (
    <div className="relative mx-auto mt-12 mb-16 sm:mt-16 sm:mb-24 lg:mb-28 w-full max-w-4xl px-4">
      {/* Ambient background glow for a polished modern appearance */}
      <div className="absolute -inset-1 rounded-[36px] bg-gradient-to-r from-primary/20 via-blue-500/10 to-indigo-500/20 blur-xl opacity-60 dark:opacity-40 pointer-events-none" />

      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card/95 dark:bg-card/85 backdrop-blur-xl shadow-2xl transition-all duration-300 hover:border-primary/40 hover:shadow-primary/5">
        {/* Top subtle highlight hairline */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/35 to-transparent pointer-events-none" />

        {/* Banner Image */}
        {promotion.imageUrl && (
          <div className="relative w-full bg-muted/20 overflow-hidden group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={promotion.imageUrl} 
              alt={promotion.title || "Promotion Banner"} 
              className="w-full object-cover max-h-[380px] sm:max-h-[440px] transition-transform duration-700 group-hover:scale-[1.01]"
            />
            {/* Soft gradient fade into card background */}
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-card via-card/50 to-transparent pointer-events-none" />
          </div>
        )}

        {/* Content Area */}
        <div className="p-6 sm:p-8 md:p-9 space-y-6">
          {/* Badges & Sponsor Link */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {promotion.primaryBadge && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 text-primary border border-primary/30 px-3.5 py-1 text-xs font-bold uppercase tracking-wider shadow-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                  <span>{promotion.primaryBadge}</span>
                </div>
              )}
              
              {promotion.secondaryBadge && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-secondary text-secondary-foreground px-3.5 py-1 text-xs font-semibold border border-border">
                  <Tag className="h-3 w-3 text-muted-foreground" />
                  <span>{promotion.secondaryBadge}</span>
                </div>
              )}
            </div>

            <Link
              href="/promotion"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-all py-1.5 px-3.5 rounded-full border border-border/70 bg-secondary/50 hover:bg-secondary hover:border-primary/30 shadow-xs"
            >
              <Megaphone className="h-3.5 w-3.5 text-primary" />
              <span>Advertise with us</span>
            </Link>
          </div>

          {/* Text Content */}
          <div className="space-y-2">
            {promotion.title && (
              <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground leading-snug">
                {promotion.title}
              </h2>
            )}
            {promotion.description && (
              <p className="text-sm sm:text-base leading-relaxed text-muted-foreground max-w-3xl">
                {promotion.description}
              </p>
            )}
          </div>

          {/* Action Button */}
          {promotion.buttonText && promotion.buttonLink && (
            <div className="pt-1">
              <a 
                href={promotion.buttonLink}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-primary via-blue-600 to-indigo-600 hover:from-primary/90 hover:to-indigo-500 px-8 py-3.5 text-sm sm:text-base font-bold text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/35 transition-all duration-200 active:scale-[0.98] cursor-pointer"
              >
                {isFacebook ? (
                  <svg className="h-4 w-4 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                ) : (
                  <Sparkles className="h-4 w-4 text-primary-foreground/90 shrink-0" />
                )}
                <span>{promotion.buttonText}</span>
                <ExternalLink className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

