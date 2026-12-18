import { NextRequest, NextResponse } from 'next/server';
import { fetchFilteredQuestions } from '@/lib/questionbank';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const revalidate = 60;

export async function GET(req: NextRequest) {
  try {
    // 1. Rate Limiting Protection (Max 180 requests/min per IP)
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`qb_questions_${clientIp}`, { limit: 180, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    const { searchParams } = new URL(req.url);

    const parsePositiveInt = (val: string | null): number | null => {
      if (!val) return null;
      const num = parseInt(val, 10);
      return !isNaN(num) && num > 0 ? num : null;
    };

    const departmentId = parsePositiveInt(searchParams.get('departmentId'));
    const examTypeId = parsePositiveInt(searchParams.get('examTypeId'));
    const semesterId = parsePositiveInt(searchParams.get('semesterId'));
    const courseId = parsePositiveInt(searchParams.get('courseId'));

    // Safe bounds clamping
    const rawPage = parseInt(searchParams.get('page') || '1', 10);
    const page = Math.max(1, isNaN(rawPage) ? 1 : rawPage);

    const rawPageSize = parseInt(searchParams.get('pageSize') || '30', 10);
    const pageSize = Math.min(Math.max(1, isNaN(rawPageSize) ? 30 : rawPageSize), 100);

    const data = await fetchFilteredQuestions({
      departmentId,
      examTypeId,
      semesterId,
      courseId,
      page,
      pageSize,
    });

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch filtered questions' },
      { status: 500 }
    );
  }
}
