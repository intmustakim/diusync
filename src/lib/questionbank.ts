import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import zlib from 'zlib';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface Department {
  id: number;
  name: string;
  shortName: string;
  publishedCount: number;
}

export interface Course {
  id: number;
  name: string;
  departmentId: number;
  departmentShortName?: string;
  departmentName?: string;
  publishedCount: number;
}

export interface QuestionSummary {
  id: number;
  department: { id: number; name: string; shortName: string };
  course: { id: number; name: string };
  semester: { id: number; name: string };
  examType: { id: number; name: string };
  viewCount?: number;
  viewsToday?: number | null;
  submissionCounts: {
    published: number;
    pendingReview?: number;
    rejected?: number;
  };
}

export interface Submission {
  id: number;
  status: string;
  fileSize: number;
  createdAt: string;
  likeCount?: number;
  dislikeCount?: number;
  viewCount?: number;
  section?: string | null;
  batch?: string | null;
  uploader?: {
    id: string;
    username?: string;
    name: string;
    image?: string;
  };
  fileUrl: string;
  fileId?: string; // Clean 12-char ID, e.g. "082c4edd94d2"
  copyCode?: string; // Clean 6-char code, e.g. "082c4e"
  text?: string;
}

export interface QuestionDetail extends QuestionSummary {
  submissions: Submission[];
  viewToken?: string;
}

export interface ExamType {
  id: number;
  name: string;
}

export interface Semester {
  id: number;
  name: string;
}

export interface QuestionBankHomeData {
  papers: number;
  courseTotal: number;
  popularQuestions: QuestionSummary[];
  newestQuestions: QuestionSummary[];
  departments: Department[];
  semesters?: Semester[];
  examTypes?: ExamType[];
}

// -------------------------------------------------------------
// PDF Clean ID Registry & Persistence
// -------------------------------------------------------------
const REGISTRY_FILE = path.join(process.cwd(), 'src', 'lib', 'pdf_registry.json');
let fileRegistry: Record<string, string> = {};

function initRegistry() {
  try {
    const dir = path.dirname(REGISTRY_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(REGISTRY_FILE)) {
      fileRegistry = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'));
    }
  } catch (e) {
    fileRegistry = {};
  }
}
initRegistry();

export function registerPdfFile(fileUrl: string): string {
  if (!fileUrl) return '';
  const match = fileUrl.match(/([a-f0-9]{8})-?([a-f0-9]{4})-?([a-f0-9]{4})-?([a-f0-9]{4})-?([a-f0-9]{12})/i);
  let id12 = '';
  if (match) {
    id12 = (match[1] + match[2]).toLowerCase(); // Exactly 12 characters
  } else {
    id12 = crypto.createHash('md5').update(fileUrl).digest('hex').slice(0, 12);
  }

  if (fileRegistry[id12] !== fileUrl) {
    fileRegistry[id12] = fileUrl;
    try {
      fs.writeFileSync(REGISTRY_FILE, JSON.stringify(fileRegistry, null, 2));
    } catch (e) {}
  }

  return id12;
}

export async function resolvePdfFile(idWithOptionalPdf: string): Promise<string | null> {
  const cleanId = idWithOptionalPdf.replace(/\.pdf$/i, '').trim().toLowerCase();

  if (fileRegistry[cleanId]) {
    return fileRegistry[cleanId];
  }

  try {
    if (fs.existsSync(REGISTRY_FILE)) {
      fileRegistry = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'));
      if (fileRegistry[cleanId]) return fileRegistry[cleanId];
    }
  } catch (e) {}

  // If cleanId is a full 36-char UUID
  if (/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(cleanId)) {
    const directUrl = `https://files.ourdiu.com/watermarked/${cleanId}.pdf`;
    registerPdfFile(directUrl);
    return directUrl;
  }

  // Fallback: warm up home data & search to register any missing papers
  try {
    const homeData = await fetchQuestionBankHome();
    const allQuestions = [...(homeData.popularQuestions || []), ...(homeData.newestQuestions || [])];
    for (const q of allQuestions) {
      if (q.id) {
        await fetchQuestionDetail(q.id);
        if (fileRegistry[cleanId]) return fileRegistry[cleanId];
      }
    }
  } catch (e) {}

  return fileRegistry[cleanId] || null;
}


// -------------------------------------------------------------
// Watermark Cleaner & DIUSync Watermark Processor
// -------------------------------------------------------------
export async function processAndWatermarkPdf(rawBytes: Uint8Array | Buffer): Promise<Uint8Array> {
  let modifiedBuf = Buffer.from(rawBytes);

  // 1. Direct stream search & replace in buffer to completely eliminate all traces of ourdiu
  let offset = 0;
  while (true) {
    const streamIdx = modifiedBuf.indexOf(Buffer.from('stream'), offset);
    if (streamIdx === -1) break;

    let dataStart = streamIdx + 6;
    if (modifiedBuf[dataStart] === 0x0d && modifiedBuf[dataStart + 1] === 0x0a) dataStart += 2;
    else if (modifiedBuf[dataStart] === 0x0a || modifiedBuf[dataStart] === 0x0d) dataStart += 1;

    const endStreamIdx = modifiedBuf.indexOf(Buffer.from('endstream'), dataStart);
    if (endStreamIdx === -1) break;

    const streamBytes = modifiedBuf.slice(dataStart, endStreamIdx);
    try {
      let decomp = zlib.inflateSync(streamBytes).toString('latin1');
      if (decomp.includes('ourdiu')) {
        decomp = decomp.replace(/\([^\)]*ourdiu[^\)]*\)\s*Tj/g, '()Tj');
        decomp = decomp.replace(/ourdiu\.com/g, 'DIUSync.com/QuestionBank');
        const recompressed = zlib.deflateSync(Buffer.from(decomp, 'latin1'));

        modifiedBuf = Buffer.concat([
          modifiedBuf.slice(0, dataStart),
          recompressed,
          modifiedBuf.slice(endStreamIdx),
        ]);
        offset = dataStart + recompressed.length + 9;
        continue;
      }
    } catch (_e) {}

    offset = endStreamIdx + 9;
  }

  // 2. Load into pdf-lib to ensure clean structure & draw modern DIUSync watermarks
  const doc = await PDFDocument.load(modifiedBuf, { ignoreEncryption: true });
  const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const watermarkText = 'DIUSync.com/QuestionBank';

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();

    // Clean top bar cover (draw pure white bar over top 22pt)
    page.drawRectangle({
      x: 0,
      y: height - 22,
      width: width,
      height: 22,
      color: rgb(1, 1, 1),
    });

    // Top Header Watermark (left-aligned)
    page.drawText(watermarkText, {
      x: 12,
      y: height - 15,
      size: 9,
      font: helveticaBold,
      color: rgb(0.2, 0.4, 0.8),
    });

    // Center Diagonal Watermark
    const textWidth = helveticaBold.widthOfTextAtSize(watermarkText, 26);
    page.drawText(watermarkText, {
      x: width / 2 - textWidth / 2 + 15,
      y: height / 2 - 35,
      size: 26,
      font: helveticaBold,
      color: rgb(0.25, 0.45, 0.85),
      opacity: 0.18,
      rotate: degrees(45),
    });
  }

  return await doc.save();
}

// -------------------------------------------------------------
// Turbo-stream Decoder & API Fetchers
// -------------------------------------------------------------
function decodeTurboStream(tokens: any[]): any {
  const memo = new Map<number, any>();

  function resolve(idx: number): any {
    if (idx === -5) return undefined;
    if (idx === -1) return null;
    if (idx === -2) return false;
    if (idx === -3) return true;
    if (idx === -4) return NaN;
    if (memo.has(idx)) return memo.get(idx);

    const val = tokens[idx];
    if (val === null || typeof val !== 'object') {
      return val;
    }

    if (Array.isArray(val)) {
      const arr: any[] = [];
      memo.set(idx, arr);
      for (const item of val) {
        arr.push(resolve(item));
      }
      return arr;
    }

    const obj: Record<string, any> = {};
    memo.set(idx, obj);
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('_')) {
        const keyIdx = parseInt(k.slice(1), 10);
        const resolvedKey = tokens[keyIdx];
        obj[resolvedKey] = resolve(v as number);
      } else {
        obj[k] = resolve(v as number);
      }
    }
    return obj;
  }

  return resolve(0);
}

let cachedHomeData: { data: QuestionBankHomeData; timestamp: number } | null = null;
let cachedCourses: { data: Course[]; timestamp: number } | null = null;
const CACHE_TTL = 3 * 60 * 1000;

export async function fetchQuestionBankHome(): Promise<QuestionBankHomeData> {
  const now = Date.now();
  if (cachedHomeData && now - cachedHomeData.timestamp < CACHE_TTL) {
    return cachedHomeData.data;
  }

  try {
    const res = await fetch('https://ourdiu.com/questions.data', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
        Accept: 'text/x-script, */*',
      },
      next: { revalidate: 180 },
    });

    if (res.ok) {
      const text = await res.text();
      const tokens = JSON.parse(text);
      const decoded = decodeTurboStream(tokens);
      const homeRoute = decoded?.['routes/questions-home'];

      if (homeRoute) {
        const payload = homeRoute.data || homeRoute;
        const [semesters, examTypes] = await Promise.all([
          fetchSemesters(),
          fetchExamTypes(),
        ]);
        const result: QuestionBankHomeData = {
          papers: payload.papers || 2730,
          courseTotal: payload.courseTotal || 293,
          popularQuestions: payload.popular?.questions || [],
          newestQuestions: payload.newest || [],
          departments: payload.departments || [],
          semesters,
          examTypes,
        };

        cachedHomeData = { data: result, timestamp: now };
        return result;
      }
    }
  } catch (err) {
    console.error('Error fetching questions.data, falling back to REST APIs:', err);
  }

  try {
    const [deptRes, questionsRes, coursesRes, semesters, examTypes] = await Promise.all([
      fetch('https://ourdiu.com/api/v1/departments', { next: { revalidate: 300 } }),
      fetch('https://ourdiu.com/api/v1/questions?page=1&pageSize=20', { next: { revalidate: 180 } }),
      fetch('https://ourdiu.com/questions/search-index', { next: { revalidate: 600 } }),
      fetchSemesters(),
      fetchExamTypes(),
    ]);

    const deptsJson = deptRes.ok ? await deptRes.json() : { items: [] };
    const questionsJson = questionsRes.ok ? await questionsRes.json() : { items: [], total: 2730 };
    const coursesJson = coursesRes.ok ? await coursesRes.json() : [];

    const result: QuestionBankHomeData = {
      papers: questionsJson.total || 2730,
      courseTotal: Array.isArray(coursesJson) ? coursesJson.length : 293,
      popularQuestions: questionsJson.items.slice(0, 4),
      newestQuestions: questionsJson.items.slice(0, 6),
      departments: deptsJson.items || [],
      semesters,
      examTypes,
    };

    cachedHomeData = { data: result, timestamp: now };
    return result;
  } catch (fallbackErr) {
    console.error('Fatal question bank fetch error:', fallbackErr);
    const [semesters, examTypes] = await Promise.all([
      fetchSemesters(),
      fetchExamTypes(),
    ]);
    return {
      papers: 2730,
      courseTotal: 293,
      popularQuestions: [],
      newestQuestions: [],
      departments: [],
      semesters,
      examTypes,
    };
  }
}

export async function fetchCourseSearchIndex(): Promise<Course[]> {
  const now = Date.now();
  if (cachedCourses && now - cachedCourses.timestamp < 10 * 60 * 1000) {
    return cachedCourses.data;
  }

  try {
    const res = await fetch('https://ourdiu.com/questions/search-index', {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      next: { revalidate: 600 },
    });

    if (res.ok) {
      const data: Course[] = await res.json();
      cachedCourses = { data, timestamp: now };
      return data;
    }
  } catch (err) {
    console.error('Error fetching search-index:', err);
  }

  return [];
}

export async function fetchQuestionDetail(id: number | string): Promise<QuestionDetail | null> {
  try {
    const res = await fetch(`https://ourdiu.com/api/v1/questions/${id}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      next: { revalidate: 120 },
    });

    if (res.ok) {
      const data: QuestionDetail = await res.json();
      // Register all submission files with clean 12-character IDs
      if (Array.isArray(data.submissions)) {
        data.submissions.forEach((sub, idx) => {
          if (sub.fileUrl) {
            sub.fileId = registerPdfFile(sub.fileUrl);
          }
          if (sub.fileId && sub.fileId.length >= 6) {
            sub.copyCode = sub.fileId.slice(0, 6).toLowerCase();
          } else {
            sub.copyCode = crypto
              .createHash('md5')
              .update(`${data.id}_${sub.id}_${idx}`)
              .digest('hex')
              .slice(0, 6)
              .toLowerCase();
          }
          sub.uploader = {
            id: 'diusync',
            name: 'DIU Sync',
          };
        });
      }
      return data;
    }
  } catch (err) {
    console.error(`Error fetching question ${id}:`, err);
  }
  return null;
}

export async function fetchCourseQuestions(
  courseId: number | string,
  page = 1,
  pageSize = 50
): Promise<{ items: QuestionSummary[]; total: number }> {
  try {
    const res = await fetch(
      `https://ourdiu.com/api/v1/questions?courseId=${courseId}&page=${page}&pageSize=${pageSize}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'application/json',
        },
        next: { revalidate: 120 },
      }
    );

    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.error(`Error fetching questions for course ${courseId}:`, err);
  }
  return { items: [], total: 0 };
}

export async function fetchSemesters(): Promise<Semester[]> {
  try {
    const res = await fetch('https://ourdiu.com/api/v1/semesters', {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      next: { revalidate: 600 },
    });
    if (res.ok) {
      const data = await res.json();
      return Array.isArray(data) ? data : data.items || [];
    }
  } catch (err) {}
  return [
    { id: 20, name: 'Fall 26' },
    { id: 15, name: 'Summer 26' },
    { id: 12, name: 'Spring 26' },
    { id: 11, name: 'Fall 25' },
    { id: 9, name: 'Summer 25' },
    { id: 13, name: 'Spring 25' },
    { id: 10, name: 'Fall 24' },
    { id: 21, name: 'Summer 24' },
    { id: 1, name: 'Spring 24' },
    { id: 2, name: 'Fall 23' },
    { id: 3, name: 'Spring 23' },
    { id: 4, name: 'Fall 22' },
    { id: 5, name: 'Summer 22' },
    { id: 7, name: 'Spring 22' },
  ];
}

export async function fetchExamTypes(): Promise<ExamType[]> {
  try {
    const res = await fetch('https://ourdiu.com/api/v1/exam-types', {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      next: { revalidate: 600 },
    });
    if (res.ok) {
      const data = await res.json();
      return Array.isArray(data) ? data : data.items || [];
    }
  } catch (err) {}
  return [
    { id: 4, name: 'Midterm' },
    { id: 1, name: 'Final' },
    { id: 5, name: 'Quiz' },
    { id: 3, name: 'Lab Midterm' },
    { id: 2, name: 'Lab Final' },
  ];
}

export async function fetchFilteredQuestions(params: {
  departmentId?: number | null;
  examTypeId?: number | null;
  semesterId?: number | null;
  courseId?: number | null;
  page?: number;
  pageSize?: number;
}): Promise<{ items: QuestionSummary[]; total: number }> {
  try {
    const query = new URLSearchParams();
    if (params.departmentId) query.set('departmentId', String(params.departmentId));
    if (params.examTypeId) query.set('examTypeId', String(params.examTypeId));
    if (params.semesterId) query.set('semesterId', String(params.semesterId));
    if (params.courseId) query.set('courseId', String(params.courseId));
    query.set('page', String(params.page || 1));
    query.set('pageSize', String(params.pageSize || 30));

    const res = await fetch(`https://ourdiu.com/api/v1/questions?${query.toString()}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      next: { revalidate: 120 },
    });

    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.error('Error fetching filtered questions:', err);
  }
  return { items: [], total: 0 };
}
