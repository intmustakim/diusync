import Link from "next/link";
import { Tag, ExternalLink, Megaphone } from "lucide-react";
import type { SiteConfig } from "@/lib/types";
import { usePreferences } from "@/lib/preferences";

export function PromotionSection({ promotion }: { promotion: Required<SiteConfig>["promotion"] }) {
  const { minimalMode } = usePreferences();
  
  if (!promotion || !promotion.enabled || minimalMode) return null;

  return (
    <div className="mx-auto mt-12 w-full max-w-4xl px-4 sm:mt-16">
      <div className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-xl transition-all">
        {/* Banner Image */}
        {promotion.imageUrl && (
          <div className="w-full bg-muted/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={promotion.imageUrl} 
              alt={promotion.title || "Promotion Banner"} 
              className="w-full object-cover max-h-[420px]"
            />
          </div>
        )}

        {/* Content Area */}
        <div className="p-6 sm:p-8">
          {/* Badges & Sponsor Link */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {promotion.primaryBadge && (
                <div className="rounded-full bg-primary px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-xs">
                  {promotion.primaryBadge}
                </div>
              )}
              
              {promotion.secondaryBadge && (
                <div className="flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1 text-xs font-semibold text-secondary-foreground border border-border">
                  <Tag className="h-3 w-3" />
                  <span>{promotion.secondaryBadge}</span>
                </div>
              )}
            </div>

            <Link
              href="/promotion"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors py-1 px-2.5 rounded-lg hover:bg-secondary/60"
            >
              <Megaphone className="h-3 w-3" />
              <span>Advertise with us</span>
            </Link>
          </div>

          {/* Text Content */}
          <div className="mb-6 space-y-2.5">
            {promotion.title && (
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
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
            <a 
              href={promotion.buttonLink}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm sm:text-base font-bold text-primary-foreground shadow-md shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98] cursor-pointer"
            >
              {promotion.buttonLink.includes('facebook.com') || promotion.buttonText.toLowerCase().includes('facebook') ? (
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              ) : null}
              <span>{promotion.buttonText}</span>
              <ExternalLink className="h-4 w-4 ml-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

