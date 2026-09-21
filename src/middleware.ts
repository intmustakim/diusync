import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Only apply to API routes for strict blocking
  if (request.nextUrl.pathname.startsWith('/api/')) {
    
    // Exception for cron jobs (typically authenticated via Authorization header or specific Vercel logic)
    if (request.nextUrl.pathname.startsWith('/api/cron')) {
      return NextResponse.next();
    }

    const secFetchSite = request.headers.get('sec-fetch-site');
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    const referer = request.headers.get('referer');

    // 1. Block explicitly cross-site browser requests
    if (secFetchSite === 'cross-site') {
      return new NextResponse('Forbidden: Cross-site API access is strictly prohibited.', { status: 403 });
    }

    // 2. Block if Origin is present but doesn't match our host
    if (origin) {
      try {
        const originUrl = new URL(origin);
        // Allow localhost for dev, but in production strictly check host
        if (originUrl.host !== host && !originUrl.host.includes('localhost')) {
          return new NextResponse('Forbidden: Invalid Origin.', { status: 403 });
        }
      } catch (e) {
        return new NextResponse('Forbidden: Invalid Origin format.', { status: 403 });
      }
    }

    // 3. Block headless/API scraping (No Origin, No Referer, No Sec-Fetch-Site)
    // Legitimate browser requests via fetch() or xhr will have at least one of these.
    // This blocks `curl`, Postman, Python `requests`, etc. from scraping the API directly.
    if (!origin && !referer && !secFetchSite) {
        return new NextResponse('Forbidden: Direct third-party API access is disabled.', { status: 403 });
    }
  }

  // Add robust security headers to all responses
  const response = NextResponse.next();
  
  // Set explicit security headers
  response.headers.set('X-Frame-Options', 'DENY'); // Prevent Clickjacking (iframe embedding)
  response.headers.set('X-Content-Type-Options', 'nosniff'); // Prevent MIME-type sniffing
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin'); // Protect referrer data
  response.headers.set('X-XSS-Protection', '1; mode=block'); // Enable XSS filter
  
  // Strict Transport Security (HSTS)
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (static files)
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
