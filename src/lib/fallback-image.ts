/**
 * DIU Sync Fallback Image Generator
 * Generates an elegant, high-contrast vector SVG fallback for missing or expired media.
 * Designed to fit perfectly in 1:1 circular avatars, responsive cards, and full-tab views.
 */

export function getFallbackSvg(
  title = "Image Not Found",
  subtitle = "The requested image is unavailable or has expired"
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="40%" r="58%">
      <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.25"/>
      <stop offset="40%" stop-color="#0284c7" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#12151e"/>
      <stop offset="50%" stop-color="#090b0f"/>
      <stop offset="100%" stop-color="#040507"/>
    </linearGradient>
    <linearGradient id="avatarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#64748b"/>
    </linearGradient>
    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.6"/>
      <stop offset="50%" stop-color="#0ea5e9" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.08"/>
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="24" flood-color="#000000" flood-opacity="0.65"/>
    </filter>
  </defs>

  <!-- Background Layer -->
  <rect width="800" height="800" fill="url(#bgGrad)"/>
  <rect width="800" height="800" fill="url(#bgGlow)"/>

  <!-- Subtle Concentric Tech Accents -->
  <circle cx="400" cy="340" r="280" fill="none" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="6 8" stroke-opacity="0.5"/>
  <circle cx="400" cy="340" r="220" fill="none" stroke="#334155" stroke-width="1" stroke-opacity="0.35"/>

  <!-- Central Avatar Container -->
  <g filter="url(#softShadow)">
    <circle cx="400" cy="340" r="160" fill="#0f172a" fill-opacity="0.85" stroke="url(#ringGrad)" stroke-width="3"/>

    <!-- Head -->
    <circle cx="400" cy="295" r="54" fill="url(#avatarGrad)"/>
    <circle cx="400" cy="295" r="48" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-opacity="0.25"/>

    <!-- Torso with Container Clip -->
    <g clip-path="url(#avatarClip)">
      <path d="M 290,470 C 290,395 340,378 400,378 C 460,378 510,395 510,470 Z" fill="url(#avatarGrad)"/>
    </g>
  </g>

  <clipPath id="avatarClip">
    <circle cx="400" cy="340" r="158"/>
  </clipPath>

  <!-- DIU Sync Brand Pill -->
  <g transform="translate(400, 560)">
    <rect x="-95" y="-18" width="190" height="36" rx="18" fill="#1e293b" fill-opacity="0.9" stroke="#38bdf8" stroke-width="1.2" stroke-opacity="0.45"/>
    <circle cx="-66" cy="0" r="4.5" fill="#38bdf8"/>
    <text x="-50" y="5" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="2.5" fill="#f8fafc">
      DIU SYNC
    </text>
  </g>

  <!-- Status Typography -->
  <text x="400" y="632" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="24" font-weight="700" fill="#f1f5f9" text-anchor="middle" letter-spacing="-0.5">
    ${title}
  </text>
  <text x="400" y="668" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14" font-weight="500" fill="#64748b" text-anchor="middle">
    ${subtitle}
  </text>
</svg>`;
}

export function createFallbackImageResponse(
  title?: string,
  subtitle?: string,
  status = 200
): Response {
  const svg = getFallbackSvg(title, subtitle);
  return new Response(svg, {
    status,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
      "X-Fallback-Image": "true",
    },
  });
}

