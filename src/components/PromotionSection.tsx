"use client";

import { useState } from "react";
import Link from "next/link";
import type { SiteConfig } from "@/lib/types";
import { usePreferences } from "@/lib/preferences";
import { normalizeMediaUrl } from "@/lib/utils";

export function PromotionSection({
  promotion,
}: {
  promotion: Required<SiteConfig>["promotion"];
}) {
  const { minimalMode } = usePreferences();
  const [imageFailed, setImageFailed] = useState(false);

  if (!promotion || !promotion.enabled || minimalMode) return null;

  const targetLink = promotion.buttonLink || "/promotion";
  const brandName = (promotion.primaryBadge || "DIUSYNC").toUpperCase();
  const badgeText = promotion.secondaryBadge || "Sponsored";
  const headline =
    promotion.title || "DIUSync - DIU routine and academic dashboard";
  const ctaText = promotion.buttonText || "Explore";
  const normalizedImageUrl = normalizeMediaUrl(promotion.imageUrl);
  const showImage = Boolean(normalizedImageUrl && !imageFailed);

  return (
    <section className="sp diu-promo-section" aria-label="Sponsored">
      <div className="w">
        <article className="ad diu-promo-card">
          <a
            className="ad-media diu-promo-media"
            href={targetLink}
            target="_blank"
            rel="sponsored noopener"
            aria-label={`${headline} (opens in a new tab)`}
          >
            {showImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={normalizedImageUrl}
                width={1200}
                height={450}
                alt={headline}
                loading="lazy"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <span className="ph diu-promo-ph" aria-hidden="true">
                <svg viewBox="150 150 720 720" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M246 170H492A342 342 0 0 1 492 854H246A56 56 0 0 1 190 798V226A56 56 0 0 1 246 170ZM322 278H492A234 234 0 0 1 492 746H322A24 24 0 0 1 298 722V302A24 24 0 0 1 322 278Z"
                  />
                  <polygon
                    points="500,394 672.8,474.6 500,565.4 327.2,474.6"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="387.7,520 387.7,617.2 500,675.5 612.3,617.2 612.3,520"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeLinejoin="round"
                    opacity="0"
                  />
                  <rect x="629" y="486" width="22" height="120" />
                  <rect x="618" y="596" width="44" height="54" rx="16" />
                </svg>
                <small>Banner area · 1200 × 450</small>
              </span>
            )}
            <span className="spb diu-promo-spb">
              <i />
              {badgeText}
            </span>
          </a>

          <div className="ad-body diu-promo-body">
            <div className="ad-top diu-promo-top">
              <span className="ad-brand diu-promo-brand">
                <i />
                {brandName}
              </span>
              <Link className="ad-adv diu-promo-adv" href="/promotion">
                <svg
                  className="i"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" />
                </svg>
                Advertise with us
              </Link>
            </div>

            <h3 className="ad-title diu-promo-title">{headline}</h3>

            <a
              className="ad-cta diu-promo-cta"
              href={targetLink}
              target="_blank"
              rel="sponsored noopener"
            >
              {ctaText}
              <svg
                className="i up-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            </a>
          </div>
        </article>
      </div>
    </section>
  );
}
