import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// --------------------------------------------------------------------------
// 1. IN-MEMORY RATE LIMITER (Edge Isolate Level)
// Note: In Serverless/Edge, this memory is per-isolate. It will reset
// frequently but still provides a strong 2nd-layer defense against bursts.
// --------------------------------------------------------------------------
interface RateLimitContext {
  count: number;
  startTime: number;
}
const rateLimitMap = new Map<string, RateLimitContext>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 30; // Max 30 requests per IP per minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const context = rateLimitMap.get(ip);

  if (!context) {
    rateLimitMap.set(ip, { count: 1, startTime: now });
    return true; // Allowed
  }

  if (now - context.startTime > RATE_LIMIT_WINDOW_MS) {
    // Reset window
    rateLimitMap.set(ip, { count: 1, startTime: now });
    return true; // Allowed
  }

  context.count += 1;
  if (context.count > MAX_REQUESTS_PER_WINDOW) {
    return false; // Rate limited
  }

  return true; // Allowed
}

// --------------------------------------------------------------------------
// 2. WAF (Web Application Firewall) RULES
// --------------------------------------------------------------------------
const suspiciousPatterns = [
  /(\%27)|(\')|(\-\-)|(\%23)|(#)/i, // Basic SQL Injection
  /(<script>)|(%3Cscript%3E)/i,      // Basic XSS
  /(\.\.\/)|(\.\.\\)/i,              // Path Traversal
];

function isSuspiciousUrl(url: string): boolean {
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url)) return true;
  }
  return false;
}

export function proxy(request: NextRequest) {
  const secFetchSite = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  const referer = request.headers.get('referer');
  const userAgent = request.headers.get('user-agent') || '';
  
  // Cloudflare & Client IP Headers
  const cfRay = request.headers.get('cf-ray');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  const xForwardedFor = request.headers.get('x-forwarded-for');
  const clientIp = cfConnectingIp || (xForwardedFor ? xForwardedFor.split(',')[0] : 'unknown');

  // Exception for cron jobs
  if (request.nextUrl.pathname.startsWith('/api/cron')) {
    return NextResponse.next();
  }

  // =========================================================================
  // LAYER 1: WEB SERVER FILTERING (Cloudflare Verification)
  // =========================================================================
  // Exception for API routes that receive direct uploads (e.g., from Vercel bypassing Cloudflare)
  if (request.nextUrl.pathname.startsWith('/api/process') || request.nextUrl.pathname.startsWith('/api/users')) {
    // We allow this because the API itself is secured by a separate API Key when talking to Render, 
    // or handles its own validation.
  } else if (!host?.includes('localhost') && !cfRay) {
    // Temporarily disabled: If Cloudflare DNS is set to "DNS Only" (Grey Cloud), cfRay is missing.
    // return new NextResponse('Forbidden: Direct access is restricted. Traffic must flow through Cloudflare.', { status: 403 });
  }

  // =========================================================================
  // LAYER 2: WAF (Web Application Firewall) FILTERING
  // =========================================================================
  // Block explicitly suspicious User-Agents (curl, wget, custom bots)
  if (/curl|wget|python-requests|java|postman|insomnia|httpclient/i.test(userAgent) && !host?.includes('localhost')) {
    return new NextResponse('Forbidden: Automated bot traffic detected (WAF-01).', { status: 403 });
  }

  // Block suspicious URL payloads (SQLi, XSS)
  if (isSuspiciousUrl(request.nextUrl.href)) {
    return new NextResponse('Forbidden: Malicious payload detected (WAF-02).', { status: 403 });
  }

  // =========================================================================
  // LAYER 3: BROWSER CORS & ANTI-SCRAPING CHECKS
  // =========================================================================
  if (secFetchSite === 'cross-site') {
    return new NextResponse('Forbidden: Cross-site API access is strictly prohibited.', { status: 403 });
  }

  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.host !== host && !originUrl.host.includes('localhost')) {
        return new NextResponse('Forbidden: Invalid Origin.', { status: 403 });
      }
    } catch (e) {
      return new NextResponse('Forbidden: Invalid Origin format.', { status: 403 });
    }
  }

  if (!origin && !referer && !secFetchSite && !host?.includes('localhost')) {
      return new NextResponse('Forbidden: Direct third-party API access is disabled.', { status: 403 });
  }

  // =========================================================================
  // LAYER 4: SERVER SIDE THROTTLING & RATE LIMITING (2nd Layer)
  // =========================================================================
  if (!host?.includes('localhost')) {
    const isAllowed = checkRateLimit(clientIp);
    if (!isAllowed) {
      return new NextResponse('Too Many Requests: Rate limit exceeded.', { 
        status: 429,
        headers: {
          'Retry-After': '60',
          'X-RateLimit-Limit': String(MAX_REQUESTS_PER_WINDOW),
        }
      });
    }
  }

  return NextResponse.next();
}

export const config = {
  // Only run middleware on /api/ routes to avoid interfering with page rendering
  matcher: '/api/:path*',
};
