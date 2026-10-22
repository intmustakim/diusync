import { NextRequest, NextResponse } from 'next/server';
import { fetchQuestionDetail, fetchCourseQuestions } from '@/lib/questionbank';

export const runtime = 'nodejs';
export const revalidate = 120;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const question = await fetchQuestionDetail(id);

    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    // Also fetch related exams for the course
    let relatedExams: any[] = [];
    if (question.course?.id) {
      const courseQuestions = await fetchCourseQuestions(question.course.id, 1, 50);
      relatedExams = (courseQuestions.items || []).filter((q) => q.id !== question.id);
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
