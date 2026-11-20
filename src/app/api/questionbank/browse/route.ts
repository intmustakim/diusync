import { NextResponse } from 'next/server';
import { fetchBrowseOptions } from '@/lib/questionbank';

export const runtime = 'nodejs';
export const revalidate = 300;

export async function GET() {
  try {
    const data = await fetchBrowseOptions();
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch browse options' },
      { status: 500 }
    );
  }
}
