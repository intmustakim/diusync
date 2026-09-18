import { Tag, ExternalLink } from "lucide-react";
import type { SiteConfig } from "@/lib/types";
import { usePreferences } from "@/lib/preferences";

export function PromotionSection({ promotion }: { promotion: Required<SiteConfig>["promotion"] }) {
  const { minimalMode } = usePreferences();
  
  if (!promotion || !promotion.enabled || minimalMode) return null;

  return (
    <div className="mx-auto mt-12 w-full max-w-4xl px-4 sm:mt-16">
      <div className="overflow-hidden rounded-[2rem] border border-border/50 bg-white dark:bg-[#1C1E26] shadow-2xl">
        {/* Banner Image */}
        {promotion.imageUrl && (
          <div className="w-full">
            <img 
              src={promotion.imageUrl} 
              alt={promotion.title || "Promotion Banner"} 
              className="w-full object-cover"
            />
          </div>
        )}

        {/* Content Area */}
        <div className="p-6 sm:p-8">
          {/* Badges */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            {promotion.primaryBadge && (
              <div className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white shadow-sm">
                {promotion.primaryBadge}
              </div>
            )}
            
            {promotion.secondaryBadge && (
              <div className="flex items-center gap-1.5 rounded-full bg-[#522960] px-4 py-1.5 text-xs font-bold tracking-widest text-white shadow-sm">
                <Tag className="h-3.5 w-3.5" />
                {promotion.secondaryBadge}
              </div>
            )}
          </div>

          {/* Text Content */}
          <div className="mb-6 space-y-3">
            {promotion.title && (
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                {promotion.title}
              </h2>
            )}
            {promotion.description && (
              <p className="text-sm leading-relaxed text-slate-600 dark:text-gray-300 sm:text-base max-w-3xl">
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
              className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-base font-bold text-white shadow-md transition-all hover:bg-blue-700 active:scale-[0.98]"
            >
              {/* Optional Facebook icon if it's a FB link, otherwise generic */}
              {promotion.buttonLink.includes('facebook.com') || promotion.buttonText.toLowerCase().includes('facebook') ? (
                <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              ) : null}
              {promotion.buttonText}
              <ExternalLink className="h-5 w-5 ml-1 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
