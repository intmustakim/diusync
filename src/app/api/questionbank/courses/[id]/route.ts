import { NextRequest, NextResponse } from 'next/server';
import { fetchCourseQuestions } from '@/lib/questionbank';

export const runtime = 'nodejs';
export const revalidate = 120;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await fetchCourseQuestions(id, 1, 50);
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch course questions' },
      { status: 500 }
    );
  }
}
