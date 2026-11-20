import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// --------------------------------------------------------------------------
// 1. IN-MEMORY SLIDING-WINDOW RATE LIMITER (Edge / Serverless Isolate Level)
// --------------------------------------------------------------------------
interface RateLimitContext {
  count: number;
  startTime: number;
}
const rateLimitMap = new Map<string, RateLimitContext>();

// Cleanup stale rate limit entries every 3 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, ctx] of rateLimitMap.entries()) {
      if (now - ctx.startTime > 3 * 60 * 1000) {
        rateLimitMap.delete(key);
      }
    }
  }, 3 * 60 * 1000);
}

function checkRateLimit(key: string, maxRequests: number, windowMs: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const context = rateLimitMap.get(key);

  if (!context || now - context.startTime > windowMs) {
    rateLimitMap.set(key, { count: 1, startTime: now });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  context.count += 1;
  if (context.count > maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  return { allowed: true, remaining: maxRequests - context.count };
}

// --------------------------------------------------------------------------
// 2. SECURITY AUDIT LOGGING & MONITORING
// --------------------------------------------------------------------------
function logSecurityAlert(type: string, ip: string, pathname: string, detail: string, userAgent: string) {
  const alert = {
    timestamp: new Date().toISOString(),
    event: 'SECURITY_ALERT',
    type,
    ip,
    pathname,
    detail,
    userAgent: userAgent.slice(0, 120),
  };
  console.warn(`[SECURITY_ALERT] ${JSON.stringify(alert)}`);
}

// --------------------------------------------------------------------------
// 3. WAF (Web Application Firewall) RULES
// --------------------------------------------------------------------------
const suspiciousPatterns = [
  /(\%27)|(\')|(\-\-)|(\%23)|(union\s+select)/i,     // SQL Injection
  /(<script>)|(%3Cscript%3E)|(javascript:)|(onerror=)/i, // XSS Payloads
  /(\.\.\/)|(\.\.\\)|(%2e%2e%2f)|(%2e%2e\/)|(\.\.%2f)/i, // Path Traversal
  /(etc\/passwd)|(etc%2fpasswd)|(win\.ini)|(boot\.ini)/i, // LFI / RFI
];

function isSuspiciousPayload(url: string): boolean {
  if (!url) return false;
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url)) return true;
  }
  try {
    const decoded = decodeURIComponent(url);
    for (const pattern of suspiciousPatterns) {
      if (pattern.test(decoded)) return true;
    }
  } catch {}
  return false;
}

// --------------------------------------------------------------------------
// 4. SECURITY HEADERS INJECTOR
// --------------------------------------------------------------------------
function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'SAMEORIGIN');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), browsing-topics=(), payment=()');
  res.headers.set('X-XSS-Protection', '1; mode=block');
  res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  return res;
}

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const host = request.headers.get('host') || '';
  const userAgent = request.headers.get('user-agent') || '';
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const secFetchSite = request.headers.get('sec-fetch-site');
  const secFetchMode = request.headers.get('sec-fetch-mode');
  const secFetchDest = request.headers.get('sec-fetch-dest');

  // Client IP resolution
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  const xForwardedFor = request.headers.get('x-forwarded-for');
  const clientIp = cfConnectingIp || (xForwardedFor ? xForwardedFor.split(',')[0].trim() : '127.0.0.1');

  // -------------------------------------------------------------------------
  // POINT 4: ENFORCE HTTPS IN PRODUCTION
  // -------------------------------------------------------------------------
  const proto = request.headers.get('x-forwarded-proto');
  if (
    process.env.NODE_ENV === 'production' &&
    proto === 'http' &&
    !host.includes('localhost') &&
    !host.includes('127.0.0.1')
  ) {
    const httpsUrl = new URL(request.url);
    httpsUrl.protocol = 'https:';
    return NextResponse.redirect(httpsUrl, 301);
  }

  // Redirect legacy /questionbank to /handnotes
  if (
    pathname === '/questionbank' ||
    pathname === '/questionbank/' ||
    pathname === '/questions' ||
    pathname === '/questions/'
  ) {
    return NextResponse.redirect(new URL('/handnotes', request.url));
  }

  // Exempt internal public file stream endpoints from cross-site header blocks
  // to allow in-app PDF renderers and download managers
  const isPublicFileRoute =
    pathname.startsWith('/api/questionbank/file/') ||
    pathname.startsWith('/api/questionbank/pdf-proxy') ||
    pathname.startsWith('/api/questionbank/figure') ||
    pathname.startsWith('/api/notice-file/') ||
    pathname.startsWith('/api/notes/stream/') ||
    pathname.startsWith('/api/community-image') ||
    pathname.startsWith('/api/faculty-image');

  const isTopLevelNavigation = secFetchMode === 'navigate' || secFetchDest === 'document';

  // -------------------------------------------------------------------------
  // POINT 7 & 10: WAF FILTERING (Anti-Bot, SQLi, XSS, Path Traversal)
  // -------------------------------------------------------------------------
  // Block known malicious vulnerability scanners and automated exploit scripts
  if (
    /sqlmap|nikto|w3af|acunetix|havij|burpsuite|masscan|zgrab/i.test(userAgent) &&
    !host.includes('localhost')
  ) {
    logSecurityAlert('WAF_BAD_BOT', clientIp, pathname, userAgent, userAgent);
    return applySecurityHeaders(
      new NextResponse('Forbidden: Malicious automated scanner detected (WAF-01).', { status: 403 })
    );
  }

  // Block suspicious URL payloads (SQL Injection, XSS, Path Traversal)
  if (
    isSuspiciousPayload(request.url) ||
    isSuspiciousPayload(request.nextUrl.href) ||
    isSuspiciousPayload(request.nextUrl.search)
  ) {
    logSecurityAlert('WAF_MALICIOUS_PAYLOAD', clientIp, pathname, request.nextUrl.search, userAgent);
    return applySecurityHeaders(
      new NextResponse('Forbidden: Malicious payload signature detected (WAF-02).', { status: 403 })
    );
  }

  // -------------------------------------------------------------------------
  // POINT 13 & 16: STRICT CORS & CSRF PROTECTION FOR MUTATING METHODS
  // -------------------------------------------------------------------------
  const isMutatingMethod = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method);

  if (isMutatingMethod && !isPublicFileRoute) {
    // 1. Cross-Site Request Forgery (CSRF) Guard
    if (secFetchSite === 'cross-site') {
      logSecurityAlert('CSRF_CROSS_SITE_MUTATION', clientIp, pathname, `method: ${request.method}`, userAgent);
      return applySecurityHeaders(
        new NextResponse('Forbidden: Cross-site mutating request rejected (CSRF-01).', { status: 403 })
      );
    }

    // 2. Origin Header Verification
    if (origin) {
      try {
        const originUrl = new URL(origin);
        const originHost = originUrl.hostname.toLowerCase();
        const currentHost = host.split(':')[0].toLowerCase();
        const isAllowed =
          originHost === currentHost ||
          originHost === 'diusync.com' ||
          originHost === 'www.diusync.com' ||
          originHost.endsWith('.diusync.com') ||
          originHost.includes('localhost') ||
          originHost.includes('127.0.0.1');

        if (!isAllowed) {
          logSecurityAlert('CORS_UNAUTHORIZED_ORIGIN', clientIp, pathname, `origin: ${origin}`, userAgent);
          return applySecurityHeaders(
            new NextResponse('Forbidden: Unauthorized Origin (CORS-01).', { status: 403 })
          );
        }
      } catch (err) {
        return applySecurityHeaders(
          new NextResponse('Forbidden: Invalid Origin format.', { status: 403 })
        );
      }
    }
  }

  // -------------------------------------------------------------------------
  // POINT 12: TIERED RATE LIMITING
  // -------------------------------------------------------------------------
  if (!host.includes('localhost') && !isPublicFileRoute) {
    // Tier A: Sensitive Auth / Admin Login (Max 10 requests per minute)
    if (pathname.startsWith('/api/admin/login') || pathname.startsWith('/api/admin/verify')) {
      const { allowed } = checkRateLimit(`auth_${clientIp}`, 10, 60 * 1000);
      if (!allowed) {
        logSecurityAlert('RATE_LIMIT_AUTH_EXCEEDED', clientIp, pathname, 'Tier A Exceeded', userAgent);
        return applySecurityHeaders(
          new NextResponse('Too Many Requests: Authentication rate limit exceeded. Please wait a moment.', {
            status: 429,
            headers: { 'Retry-After': '60' },
          })
        );
      }
    }

    // Tier B: General API Endpoints (Max 60 requests per minute)
    const { allowed, remaining } = checkRateLimit(`api_${clientIp}`, 60, 60 * 1000);
    if (!allowed) {
      logSecurityAlert('RATE_LIMIT_API_EXCEEDED', clientIp, pathname, 'Tier B Exceeded', userAgent);
      return applySecurityHeaders(
        new NextResponse('Too Many Requests: General API rate limit exceeded.', {
          status: 429,
          headers: {
            'Retry-After': '60',
            'X-RateLimit-Limit': '60',
            'X-RateLimit-Remaining': String(remaining),
          },
        })
      );
    }
  }

  const response = NextResponse.next();
  return applySecurityHeaders(response);
}

export const config = {
  // Run middleware on all API routes
  matcher: '/api/:path*',
};
