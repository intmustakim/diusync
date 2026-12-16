import { NextRequest, NextResponse } from 'next/server';
import { fetchQuestionDetail, fetchCourseQuestions, compareQuestionsByRecency } from '@/lib/questionbank';
import { getBbaQuestionDetail, isBbaNumericId } from '@/lib/bba-questions';
import { sanitizeId } from '@/lib/security';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const revalidate = 120;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`qb_detail_${clientIp}`, { limit: 180, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    const { id } = await params;
    const cleanId = sanitizeId(id);
    if (!cleanId) {
      return NextResponse.json({ error: 'Valid Question ID is required' }, { status: 400 });
    }

    if (isBbaNumericId(cleanId)) {
      const bbaResult = await getBbaQuestionDetail(Number(cleanId));
      if (!bbaResult) {
        return NextResponse.json({ error: 'Question not found' }, { status: 404 });
      }
      return NextResponse.json(bbaResult);
    }

    const question = await fetchQuestionDetail(cleanId);

    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    // Also fetch related exams for the course
    let relatedExams: any[] = [];
    if (question.course?.id) {
      const courseQuestions = await fetchCourseQuestions(question.course.id, 1, 50);
      relatedExams = (courseQuestions.items || [])
        .filter((q) => q.id !== question.id)
        .sort(compareQuestionsByRecency);
    }

    return NextResponse.json({
      question,
      relatedExams,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch question' },
      { status: 500 }
    );
  }
}
