import { NextRequest, NextResponse } from 'next/server';
import { findSuggestedQuestionsForNote } from '@/lib/questionbank';

export const runtime = 'nodejs';
export const revalidate = 120;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const department = searchParams.get('department') || searchParams.get('dept') || '';
    const courseCode = searchParams.get('courseCode') || searchParams.get('code') || '';
    const courseTitle = searchParams.get('courseTitle') || '';
    const title = searchParams.get('title') || '';

    const data = await findSuggestedQuestionsForNote({
      department,
      courseCode,
      courseTitle,
      title,
    });

    return NextResponse.json({
      success: true,
      ...data,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to find suggested questions' },
      { status: 500 }
    );
  }
}
