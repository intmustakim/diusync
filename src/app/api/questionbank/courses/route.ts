import { NextRequest, NextResponse } from 'next/server';
import { fetchCourseSearchIndex } from '@/lib/questionbank';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const revalidate = 600;

export async function GET(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`qb_courses_${clientIp}`, { limit: 180, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawQ = searchParams.get('q') || '';
    // Truncate query to 100 chars and strip control characters
    const q = rawQ.slice(0, 100).replace(/[\u0000-\u001F\u007F-\u009F]/g, "").trim().toLowerCase();
    const departmentId = searchParams.get('departmentId');

    let courses = await fetchCourseSearchIndex();

    if (departmentId) {
      const deptIdNum = parseInt(departmentId, 10);
      if (!isNaN(deptIdNum)) {
        courses = courses.filter((c) => c.departmentId === deptIdNum);
      }
    }

    if (q) {
      courses = courses.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.departmentShortName?.toLowerCase().includes(q) ||
          c.departmentName?.toLowerCase().includes(q)
      );
    }

    return NextResponse.json(courses, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch courses' },
      { status: 500 }
    );
  }
}
