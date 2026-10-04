import { NextResponse } from "next/server";

export const revalidate = 86400; // Cache single notices for a day since they don't change often

export async function GET(request: Request, { params }: { params: { slug: string } }) {
  try {
    const { slug } = await params;
    const url = `https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice/${slug}`;
    
    const res = await fetch(url, {
      next: { revalidate: 86400 } 
    });

    if (!res.ok) {
      throw new Error(`DIU API responded with status: ${res.status}`);
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("DIU Notice Detail Error:", error);
    return NextResponse.json({ error: "Failed to fetch notice details" }, { status: 500 });
  }
}
