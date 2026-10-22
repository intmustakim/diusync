import { NextRequest, NextResponse } from 'next/server';
import { fetchCourseSearchIndex } from '@/lib/questionbank';

export const runtime = 'nodejs';
export const revalidate = 600;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const departmentId = searchParams.get('departmentId');

    let courses = await fetchCourseSearchIndex();

    if (departmentId) {
      const deptIdNum = parseInt(departmentId, 10);
      courses = courses.filter((c) => c.departmentId === deptIdNum);
    }

    if (q) {
      courses = courses.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.departmentShortName?.toLowerCase().includes(q) ||
          c.departmentName?.toLowerCase().includes(q)
      );
    }

    return NextResponse.json(courses);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch courses' },
      { status: 500 }
    );
  }
}
