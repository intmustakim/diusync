import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';

const activeScans = new Set<string>();

function convertScannedToParsed(scanned: any, qid: string) {
  const header = {
    university: scanned.header?.university || 'Daffodil International University',
    faculty: scanned.header?.faculty || '',
    department: scanned.header?.department || '',
    examTitle: scanned.header?.examTitle || '',
    courseCode: scanned.header?.courseCode || '',
    courseTitle: scanned.header?.courseTitle || '',
    sectionsAndTeachers: scanned.header?.sectionsAndTeachers || '',
    time: scanned.header?.time || '2:00 Hrs',
    marks: scanned.header?.marks || '40',
    answerAll: scanned.header?.answerAll || 'Answer ALL Questions',
    instructions: scanned.header?.instructions || '[The figures in the right margin indicate the full marks and corresponding course outcomes. All portions of each question must be answered sequentially.]'
  };

  const pages: any[] = [];
  const allGroups: any[] = [];

  for (const page of (scanned.pages || [])) {
    const pageGroups: any[] = [];
    const groupMap = new Map();

    for (const q of (page.questions || [])) {
      const mainNumClean = String(q.mainNum || '1').replace(/[^0-9]/g, '');
      const mainLabel = `${mainNumClean}.`;

      if (!groupMap.has(mainLabel)) {
        const grp = {
          mainNum: mainLabel,
          rows: []
        };
        groupMap.set(mainLabel, grp);
        pageGroups.push(grp);
        allGroups.push(grp);
      }

      const grp = groupMap.get(mainLabel);
      const subClean = String(q.subNum || '').replace(/[\(\)\.]/g, '').trim().toLowerCase();
      const subLabel = subClean ? `(${subClean})` : '';

      let text = q.text || '';
      let tableData = q.tableData || null;

      // Check if text contains LaTeX tabular
      const tabMatch = text.match(/\\begin\{tabular\}\{[^}]*\}([\s\S]*?)\\end\{tabular\}/i);
      if (tabMatch) {
        text = text.replace(tabMatch[0], '').trim();
        const rawRows = tabMatch[1].split('\\\\').map((r: string) => r.replace(/\\hline/g, '').trim()).filter(Boolean);
        const headers: string[] = [];
        const rows: string[][] = [];
        rawRows.forEach((r: string, idx: number) => {
          const cells = r.split('&').map((c: string) => c.trim().replace(/\\textbf\{([^}]+)\}/g, '$1').replace(/\\&/g, '&').replace(/\\\\/g, '').replace(/\\/g, '').trim());
          if (idx === 0) headers.push(...cells);
          else rows.push(cells);
        });
        if (headers.length > 0) {
          tableData = { headers, rows };
        }
      }

      const figures: any[] = [];
      if (q.hasFigure) {
        figures.push({
          id: `fig-g${mainNumClean}.${subClean || '1'}-1`,
          description: q.figureDescription || `Figure for Question ${mainNumClean}${subLabel}`,
          kind: 'custom',
          imageUrl: `/figures/${qid}/q${mainNumClean}${subClean}.svg`
        });
      }

      grp.rows.push({
        subNum: subLabel,
        text,
        bulletItems: [],
        displayMath: q.displayMath || null,
        displayMathUnderline: false,
        afterText: null,
        marks: String(q.marks || ''),
        clo: String(q.clo || ''),
        level: String(q.level || ''),
        figures,
        tableData
      });
    }

    pages.push(pageGroups);
  }

  return {
    header,
    preamble: scanned.preamble,
    groups: allGroups,
    pages
  };
}

/**
 * Serves 100% 1:1 Gemini Vision Scanned Question Papers.
 * Automatically scans on-the-fly for any question in the bank if not already cached.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id')?.trim();

    if (!id) {
      return NextResponse.json({ error: 'Question ID required' }, { status: 400 });
    }

    const scannedPath = path.join(process.cwd(), 'public', 'scanned_papers', `${id}.json`);

    // 1. If pre-scanned on disk, serve immediately
    if (fs.existsSync(scannedPath)) {
      activeScans.delete(id);
      const data = JSON.parse(fs.readFileSync(scannedPath, 'utf-8'));
      const parsed = convertScannedToParsed(data, id);
      return NextResponse.json({ success: true, paper: parsed });
    }

    // 2. If scan already running in background, tell client to poll
    if (activeScans.has(id)) {
      return NextResponse.json({ success: false, scanning: true, message: 'Scan in progress' }, { status: 202 });
    }

    // 3. On Vercel serverless, Python pipeline cannot run locally
    if (process.env.VERCEL === '1' || process.env.VERCEL === 'true') {
      return NextResponse.json({ success: false, scanning: false, unavailable: true }, { status: 404 });
    }

    // 4. Trigger non-blocking background scan via Python & Gemini Vision
    try {
      activeScans.add(id);
      const { spawn } = require('child_process');
      const child = spawn('python', ['scripts/auto_scan_pipeline.py', id], {
        detached: true,
        stdio: 'ignore'
      });
      child.unref();

      // Clear scan lock after 45 seconds fallback
      setTimeout(() => {
        activeScans.delete(id);
      }, 45000);
    } catch (e: any) {
      activeScans.delete(id);
      console.error('Background paper scanning trigger error:', e.message);
    }

    return NextResponse.json({ success: false, scanning: true, message: 'Scan initiated' }, { status: 202 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
