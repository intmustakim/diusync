import { NextRequest, NextResponse } from 'next/server';
import { fetchFilteredQuestions } from '@/lib/questionbank';

export const runtime = 'nodejs';
export const revalidate = 60;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const departmentId = searchParams.get('departmentId')
      ? parseInt(searchParams.get('departmentId')!, 10)
      : null;
    const examTypeId = searchParams.get('examTypeId')
      ? parseInt(searchParams.get('examTypeId')!, 10)
      : null;
    const semesterId = searchParams.get('semesterId')
      ? parseInt(searchParams.get('semesterId')!, 10)
      : null;
    const courseId = searchParams.get('courseId')
      ? parseInt(searchParams.get('courseId')!, 10)
      : null;
    const page = searchParams.get('page')
      ? parseInt(searchParams.get('page')!, 10)
      : 1;
    const pageSize = searchParams.get('pageSize')
      ? parseInt(searchParams.get('pageSize')!, 10)
      : 30;

    const data = await fetchFilteredQuestions({
      departmentId,
      examTypeId,
      semesterId,
      courseId,
      page,
      pageSize,
    });

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch filtered questions' },
      { status: 500 }
    );
  }
}
