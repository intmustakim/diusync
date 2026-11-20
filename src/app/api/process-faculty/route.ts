import { NextResponse } from 'next/server';
import * as xlsx from 'xlsx';
import { verifyAdminRequest } from '@/lib/server-auth';

/**
 * Faculty Excel Parser — Deterministic, header-aware.
 * Protected by Admin Authentication and strict file size/extension validation.
 */
export async function POST(request: Request) {
  // 1. Enforce Admin Authentication
  const authCheck = await verifyAdminRequest(request);
  if (!authCheck.authorized) {
    return authCheck.response;
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: 'Uploaded faculty document exceeds 15MB limit.' }, { status: 413 });
    }

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls') && !fileName.endsWith('.csv')) {
      return NextResponse.json({ error: 'Invalid file format. Only Excel (.xlsx, .xls) and CSV spreadsheets are accepted.' }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();

    try {
      const workbook = xlsx.read(buffer, { type: 'array', cellText: true, cellDates: true });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];

      // Read raw rows — header:1 gives us string-keyed rows only after parsing headers.
      // We use header:1 (array mode) to find the header row ourselves first.
      const jsonData = xlsx.utils.sheet_to_json(sheet, {
        header: 1,
        defval: null,
        raw: false,  // coerce numbers/dates to strings
      }) as any[][];

      const teachers: any[] = [];

      // ─── Step 1: Detect the header row ──────────────────────────────────────
      // We look for a row that contains at least 2 of these keywords.
      const HEADER_KEYWORDS: Record<string, string> = {
        name:        'name',
        initial:     'initial',
        designation: 'designation',
        department:  'department',
        dept:        'department',
        email:       'email',
        phone:       'number',
        mobile:      'number',
        number:      'number',
        contact:     'number',
      };

      let headerRowIndex = -1;
      const colMap: Record<string, number> = {}; // fieldName → colIndex

      for (let i = 0; i < Math.min(jsonData.length, 15); i++) {
        const row = jsonData[i];
        if (!row) continue;

        let matched = 0;
        const tempMap: Record<string, number> = {};

        for (let j = 0; j < row.length; j++) {
          const cellText = String(row[j] ?? '').trim().toLowerCase();
          for (const [keyword, field] of Object.entries(HEADER_KEYWORDS)) {
            if (cellText.includes(keyword)) {
              tempMap[field] = j;
              matched++;
              break;
            }
          }
        }

        if (matched >= 2) {
          headerRowIndex = i;
          Object.assign(colMap, tempMap);
          break;
        }
      }

      // ─── Step 2: Extract rows ─────────────────────────────────────────────
      const startRow = headerRowIndex >= 0 ? headerRowIndex + 1 : 0;
      const hasHeaderMap = Object.keys(colMap).length >= 2;

      for (let i = startRow; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0) continue;

        const rowStr = row.map(c => String(c ?? '')).join('').trim();
        if (!rowStr) continue;

        let initial: string | null = null;
        let name: string | null = null;
        let designation: string | null = null;
        let department: string | null = null;
        let email: string | null = null;
        let number: string | null = null;

        if (hasHeaderMap) {
          // ── Header-aware extraction ──────────────────────────────────────
          const get = (field: string) =>
            colMap[field] !== undefined
              ? String(row[colMap[field]] ?? '').trim() || null
              : null;

          initial     = get('initial');
          name        = get('name');
          designation = get('designation');
          department  = get('department');
          email       = get('email');
          number      = get('number');

        } else {
          // ── Heuristic fallback (no recognisable header) ──────────────────
          for (let j = 0; j < row.length; j++) {
            const cell = String(row[j] ?? '').trim();
            if (!cell) continue;

            if (/^[A-Z]{2,5}$/.test(cell)) {
              // Short ALL-CAPS → likely an initial
              if (!initial) initial = cell;

            } else if (cell.includes('@')) {
              email = cell;

            } else if (/^[\d\s\-+()]{7,15}$/.test(cell)) {
              // Looks like a phone number
              number = cell;

            } else if (cell.length > 4) {
              // Longer text — could be name, designation, or department
              if (!name) {
                name = cell;
              } else if (!designation && /\b(lecturer|professor|assistant|associate|instructor|dr\.|md\.|ms\.|mr\.)/i.test(cell)) {
                designation = cell;
              } else if (!department) {
                department = cell;
              }
            }
          }
        }

        // Skip if we don't have the bare minimum
        if (!name) continue;

        // Normalise initial — strip dots and spaces, uppercase (e.g. "S. H. N" → "SHN")
        if (initial) initial = initial.replace(/[\.\s]/g, '').toUpperCase();

        // If initial is missing, derive from name
        if (!initial && name) {
          initial = name
            .split(/\s+/)
            .filter(w => w.length > 0)
            .map(w => w[0].toUpperCase())
            .join('');
        }

        teachers.push({
          id:          `fac_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          initial:     initial ?? null,
          name:        name ?? null,
          designation: designation ?? null,
          department:  department ?? null,
          email:       email ?? null,
          number:      number ?? null,
        });
      }

      if (teachers.length === 0) {
        return NextResponse.json(
          { error: 'No valid faculty data found. Make sure your file has at least a Name column.' },
          { status: 400 }
        );
      }

      return NextResponse.json({ teachers, total: teachers.length });

    } catch (e) {
      console.error('Faculty parse error:', e);
      return NextResponse.json(
        { error: 'Failed to parse file. Please upload a valid XLSX or CSV file.' },
        { status: 400 }
      );
    }

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
