import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const secFetchSite = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  const referer = request.headers.get('referer');

  // Exception for cron jobs (typically authenticated via Authorization header or Vercel logic)
  if (request.nextUrl.pathname.startsWith('/api/cron')) {
    return NextResponse.next();
  }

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
  // We ignore localhost to prevent breaking local development (e.g. server-side fetches).
  if (!origin && !referer && !secFetchSite && !host?.includes('localhost')) {
      return new NextResponse('Forbidden: Direct third-party API access is disabled.', { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  // Only run middleware on /api/ routes to avoid interfering with page rendering and HMR
  matcher: '/api/:path*',
};
