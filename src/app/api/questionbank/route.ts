import { NextResponse } from 'next/server';
import { fetchQuestionBankHome } from '@/lib/questionbank';

export const runtime = 'nodejs';
export const revalidate = 180;

export async function GET() {
  try {
    const data = await fetchQuestionBankHome();
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch question bank data' },
      { status: 500 }
    );
  }
}
