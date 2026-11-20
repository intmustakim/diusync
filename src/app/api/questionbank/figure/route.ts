import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';

/**
 * Serves authentic high-resolution vector SVG question figures dynamically.
 * Priority: Pure scalable SVG > Vectorized cache > On-the-fly extraction
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const questionId = searchParams.get('questionId')?.trim();
    const mainNum = searchParams.get('main')?.trim() || '';
    const subNum = searchParams.get('sub')?.trim() || '';
    const name = searchParams.get('name')?.trim() || '';

    if (!questionId) {
      return new NextResponse('Question ID required', { status: 400 });
    }

    const vectorsDir = path.join(process.cwd(), 'public', 'figures', 'vectors');
    const questionFiguresDir = path.join(process.cwd(), 'public', 'figures', questionId);

    // Helper: Serve SVG
    const serveSvg = (filePath: string) => {
      const svgBuffer = fs.readFileSync(filePath);
      return new NextResponse(svgBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    };

    // Helper: Serve PNG
    const servePng = (filePath: string) => {
      const fileBuffer = fs.readFileSync(filePath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    };

    // 1. Direct name lookup
    if (name) {
      const cleanName = name.replace(/\.(svg|png)$/i, '');
      
      // Check vectors dir first for SVG
      const vectorSvgPath = path.join(vectorsDir, `${cleanName}.svg`);
      if (fs.existsSync(vectorSvgPath)) return serveSvg(vectorSvgPath);

      // Check question dir for SVG
      const qSvgPath = path.join(questionFiguresDir, `${cleanName}.svg`);
      if (fs.existsSync(qSvgPath)) return serveSvg(qSvgPath);

      // Fallback to PNG
      const qPngPath = path.join(questionFiguresDir, `${cleanName}.png`);
      if (fs.existsSync(qPngPath)) return servePng(qPngPath);
    }

    // 2. Lookup by mainNum and subNum
    const cleanMain = mainNum.replace(/[^0-9]/g, '');
    const cleanSub = subNum.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (fs.existsSync(questionFiguresDir)) {
      const files = fs.readdirSync(questionFiguresDir);

      // Prefer SVG match
      const svgMatch = files.find((f) => {
        const lf = f.toLowerCase();
        if (!lf.endsWith('.svg')) return false;
        if (cleanMain && cleanSub) {
          return lf.startsWith(`q${cleanMain}${cleanSub}`) || lf.includes(`${cleanMain}${cleanSub}`);
        }
        if (cleanMain) return lf.startsWith(`q${cleanMain}`);
        return false;
      });

      if (svgMatch) {
        return serveSvg(path.join(questionFiguresDir, svgMatch));
      }

      // If PNG exists but SVG does not, run Gemini Vectorizer on the fly
      const pngMatch = files.find((f) => {
        const lf = f.toLowerCase();
        if (!lf.endsWith('.png')) return false;
        if (cleanMain && cleanSub) {
          return lf.startsWith(`q${cleanMain}${cleanSub}`) || lf.includes(`${cleanMain}${cleanSub}`);
        }
        if (cleanMain) return lf.startsWith(`q${cleanMain}`);
        return false;
      });

      if (pngMatch) {
        const pngFullPath = path.join(questionFiguresDir, pngMatch);
        const svgFullPath = pngFullPath.replace(/\.png$/i, '.svg');
        try {
          const { execSync } = require('child_process');
          execSync(`node scripts/gemini_vectorizer.js "${pngFullPath}" "${svgFullPath}"`, { timeout: 25000 });
          if (fs.existsSync(svgFullPath)) {
            return serveSvg(svgFullPath);
          }
        } catch (e) {
          console.error('On-the-fly Gemini vectorization failed:', e);
        }
        return servePng(pngFullPath);
      }
    }

    // 3. Auto-Extract & Vectorize from PDF on-the-fly for any question in the bank
    try {
      const { execSync } = require('child_process');
      execSync(`python scripts/auto_extract_figure.py ${questionId} ${cleanMain} ${cleanSub}`, { timeout: 35000 });
      if (fs.existsSync(questionFiguresDir)) {
        const newFiles = fs.readdirSync(questionFiguresDir);
        const newSvg = newFiles.find(
          (f) =>
            f.toLowerCase().endsWith('.svg') &&
            (cleanMain && cleanSub
              ? f.toLowerCase().includes(`q${cleanMain}${cleanSub}`)
              : cleanMain
              ? f.toLowerCase().includes(`q${cleanMain}`)
              : true)
        );
        if (newSvg) {
          return serveSvg(path.join(questionFiguresDir, newSvg));
        }
      }
    } catch (e) {
      console.error('On-the-fly auto extraction & vectorization failed:', e);
    }

    return new NextResponse('Figure not found', { status: 404 });
  } catch (err: any) {
    console.error('Error serving question figure:', err);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
