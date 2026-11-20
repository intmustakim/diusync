/**
 * Rule-based Universal DIU Question Parser & Mathematical Formula Mapper
 * Zero AI / Zero External API Dependencies - Pure TypeScript Regex & AST
 * Built for 1:1 Exact Replicas of Daffodil International University Exam Papers
 */

import { GEMINI_SCANNED_PAPERS } from './gemini-scanned-papers-data';

export interface DiuPaperHeader {
  university: string;
  faculty: string;
  department: string;
  examTitle: string;
  courseCode: string;
  courseTitle: string;
  sectionsAndTeachers: string;
  time: string;
  marks: string;
  answerAll: string;
  instructions: string;
}

export interface DiuQuestionBullet {
  num: string;
  text: string;
}

export interface DiuQuestionFigure {
  id: string;
  description: string;
  rawTag: string;
  imageUrl?: string;
  kind:
    | 'isomorphic_graphs'
    | 'mst_weighted_graph'
    | 'bipartite_graph'
    | 'directed_graph'
    | 'hamiltonian_graph'
    | 'eulerian_graph'
    | 'game_tree'
    | 'circuit_diagram'
    | 'plot_graph'
    | 'generic_graph'
    | 'generic_figure';
  leftTitle?: string;
  rightTitle?: string;
}

export interface DiuQuestionTableData {
  headers: string[];
  rows: string[][];
}

export interface DiuQuestionRow {
  subNum: string; // e.g. "(a)", "(b)", or "" if single row
  text: string;
  bulletItems: DiuQuestionBullet[];
  displayMath: string | null;
  displayMathUnderline?: boolean;
  afterText: string | null;
  marks: string; // "2", "3", "5", "2+3=5"
  clo: string;   // "CLO1", "CLO-1", "CO-1"
  level: string; // "Level-2", "C3", "Level-4"
  figures: DiuQuestionFigure[];
  tableData: DiuQuestionTableData | null;
}

export interface DiuQuestionGroup {
  mainNum: string; // "1.", "2.", "3.", "4."
  rows: DiuQuestionRow[];
}

export interface ParsedDiuPaper1to1 {
  header: DiuPaperHeader;
  preamble?: string;
  groups: DiuQuestionGroup[];
  pages: DiuQuestionGroup[][];
}

export interface DiuParserDefaults {
  questionId?: number | string;
  defaultCourseName?: string;
  defaultExamType?: string;
  defaultSemester?: string;
  defaultDept?: string;
  defaultCourseCode?: string;
  defaultFaculty?: string;
}

/**
 * Converts ASCII math and matrix syntax to standard LaTeX string for KaTeX rendering
 */
export function convertAsciiMathToLatex(raw: string): string {
  let s = raw;

  // 1. Matrices: Nested list format: A = [[0, 10, 0, 0, 5, 0], [0, 0, 15, 0, 0, 0], ...]
  s = s.replace(/([A-Za-z]\s*=\s*)?\[\s*(\[[0-9\s,\.\-]+\](?:\s*,\s*\[[0-9\s,\.\-]+\])+)\s*\]/g, (_, prefix, body) => {
    const rowMatches = body.match(/\[([0-9\s,\.\-]+)\]/g);
    if (!rowMatches) return _;
    const rows = rowMatches.map((r: string) => {
      const inner = r.replace(/^\[|\]$/g, '').trim();
      return inner.split(',').map((n: string) => n.trim()).join(' & ');
    });
    return `${prefix || ''}\\begin{pmatrix} ${rows.join(' \\\\ ')} \\end{pmatrix}`;
  });

  // 2. Matrices: Semicolon format: [1 -2 1; 2 3 1]
  s = s.replace(/\[\s*([0-9\s\-]+);\s*([0-9\s\-]+)(?:;\s*([0-9\s\-]+))?\s*\]/g, (_, r1, r2, r3) => {
    const formatRow = (r: string) => r.trim().split(/\s+/).join(' & ');
    const rows = [formatRow(r1), formatRow(r2)];
    if (r3) rows.push(formatRow(r3));
    return `\\begin{pmatrix} ${rows.join(' \\\\ ')} \\end{pmatrix}`;
  });

  // 3. Partial/Double derivatives:
  s = s.replace(/\(d\^2\s*([a-zA-Z])\)\s*\/\s*\(d([a-zA-Z])\^2\)/g, '\\frac{\\partial^2 $1}{\\partial $2^2}');
  s = s.replace(/\(d\^2\s*([a-zA-Z])\)\s*\/\s*\(dy\^2\)/g, '\\frac{\\partial^2 $1}{\\partial y^2}');
  s = s.replace(/\(d\^2\s*([a-zA-Z])\)\s*\/\s*\(dx\^2\)/g, '\\frac{\\partial^2 $1}{\\partial x^2}');

  // 4. Single derivatives: dy/dx -> \frac{dy}{dx}
  s = s.replace(/\bd([a-zA-Z])\/d([a-zA-Z])\b/g, '\\frac{d$1}{d$2}');

  // 5. Integrals: ∫_1^2 or \int_1^2
  s = s.replace(/(?:∫|\\int)_([0-9a-zA-Z\\]+)\^([0-9a-zA-Z\\]+)/g, '\\int_{$1}^{$2}');
  s = s.replace(/∫/g, '\\int ');

  // 6. Fractions with parentheses: (1 + x) / (5 - x) -> \frac{1 + x}{5 - x}
  s = s.replace(/\(([^)]+)\)\s*\/\s*\(([^)]+)\)/g, '\\frac{$1}{$2}');

  // 7. Square root: sqrt(...) -> \sqrt{...}
  s = s.replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}');

  // 8. Greek letters
  s = s.replace(/\bphi\b/g, '\\varphi');
  s = s.replace(/\bpi\b/g, '\\pi');
  s = s.replace(/\btheta\b/g, '\\theta');
  s = s.replace(/\balpha\b/g, '\\alpha');
  s = s.replace(/\bbeta\b/g, '\\beta');

  // 9. Logic and set operators
  s = s.replace(/∧/g, '\\land ');
  s = s.replace(/∨/g, '\\lor ');
  s = s.replace(/¬/g, '\\neg ');
  s = s.replace(/→/g, '\\to ');
  s = s.replace(/↔/g, '\\leftrightarrow ');
  s = s.replace(/∃/g, '\\exists ');
  s = s.replace(/∀/g, '\\forall ');
  s = s.replace(/∅/g, '\\emptyset ');

  // 10. Simple fractions: \pi/2 -> \frac{\pi}{2}, 2/x -> \frac{2}{x}
  s = s.replace(/(\\pi|[a-zA-Z0-9]+)\s*\/\s*([a-zA-Z0-9]+)/g, '\\frac{$1}{$2}');

  // 11. Inverse trig functions: cos^-1, sin^-1, tan^-1
  s = s.replace(/\b(sin|cos|tan)\^-1\s*(\\?[a-zA-Z]+)?/g, (_, fn, arg) => `\\${fn}^{-1}${arg ? ' ' + arg : ''}`);

  // 12. Standard trig and logarithmic functions
  s = s.replace(/(?<!\\)\b(sin|cos|tan|sec|csc|cot|ln|log|exp)\b/g, '\\$1');

  // 13. Exponents with parentheses: expr^(something)
  s = s.replace(/([a-zA-Z0-9\\)]+)\^\(([^)]+)\)/g, '$1^{$2}');

  // 14. Exponents without parentheses: 5^x, x^2, phi^2
  s = s.replace(/([a-zA-Z0-9\\)]+)\^([a-zA-Z0-9]+)/g, '$1^{$2}');

  // 15. Inequalities & limits: <=, >=, !=, inf
  s = s.replace(/<=/g, '\\le ');
  s = s.replace(/>=/g, '\\ge ');
  s = s.replace(/!=/g, '\\neq ');
  s = s.replace(/\binf\b/g, '\\infty');

  return s;
}

/**
 * Extracts and formats piecewise function into LaTeX cases
 */
export function extractPiecewiseLatex(text: string): { prompt: string; latex: string | null; afterText: string | null } {
  const bracedMatch = text.match(/([a-zA-Z]\([a-zA-Z]\))\s*=\s*\{\s*\n?([\s\S]+?)(?:\}\s*|\n\s*(?=[A-Z][a-z]+|\d+\.)|$)/i);
  if (bracedMatch && (bracedMatch[2].includes(',') || bracedMatch[2].includes(';'))) {
    const fnName = bracedMatch[1];
    const rawCases = bracedMatch[2].split('\n').map((l) => l.trim()).filter(Boolean);
    const caseLines = [];
    for (const c of rawCases) {
      const parts = c.split(/[,;]/);
      if (parts.length >= 2) {
        const val = convertAsciiMathToLatex(parts[0].trim());
        const cond = convertAsciiMathToLatex(parts.slice(1).join(',').trim());
        caseLines.push(`${val}, & \\text{when } ${cond}`);
      } else {
        caseLines.push(convertAsciiMathToLatex(c));
      }
    }
    const latex = `${fnName} = \\begin{cases} ${caseLines.join(' \\\\ ')} \\end{cases}`;
    const prompt = text.slice(0, bracedMatch.index).trim();
    const afterRaw = text.slice((bracedMatch.index || 0) + bracedMatch[0].length).trim();
    const afterText = afterRaw.replace(/^\.?\s*/, '').trim() || null;
    return { prompt, latex, afterText };
  }

  const whenMatch = text.match(/([a-zA-Z]\([a-zA-Z]\))\s*[:=]\s*\{?([\s\S]*?when[\s\S]*?)\}?(?=(?:Estimate|Compute|Find|Calculate|Then|Check)\b|$)/i);
  if (whenMatch) {
    const fnName = whenMatch[1];
    const body = whenMatch[2].trim();
    const parts = body.split(/,\s*(?=[^,]+when)/i);

    if (parts.length >= 2) {
      const cases = parts.map((part) => {
        const sub = part.split(/\bwhen\b/i);
        if (sub.length === 2) {
          const expr = convertAsciiMathToLatex(sub[0].trim());
          const cond = convertAsciiMathToLatex(sub[1].trim());
          return `${expr}, & \\text{when } ${cond}`;
        }
        return convertAsciiMathToLatex(part.trim());
      });

      const latex = `${fnName} = \\begin{cases} ${cases.join(' \\\\ ')} \\end{cases}`;
      const prompt = text.slice(0, whenMatch.index).trim();
      const afterRaw = text.slice((whenMatch.index || 0) + whenMatch[0].length).trim();
      const afterText = afterRaw.replace(/^\.?\s*/, '').trim() || null;
      return { prompt, latex, afterText };
    }
  }

  return { prompt: text, latex: null, afterText: null };
}

/**
 * Extracts centered display equations dynamically (fractions, matrices, formulas)
 */
export function extractDisplayMath(text: string): { prompt: string; displayMath: string | null; isUnderlined?: boolean; afterText: string | null } {
  // Check for Matrix equations: e.g. A = [[0, 10, ...], ...]
  const matrixMatch = text.match(/\b([A-Za-z]\s*=\s*\[\s*\[[0-9\s,\.\-]+\][\s\S]*?\]\s*\])/);
  if (matrixMatch && typeof matrixMatch.index === 'number') {
    const prompt = text.slice(0, matrixMatch.index).trim();
    const rawMatrix = matrixMatch[1];
    const displayMath = convertAsciiMathToLatex(rawMatrix);
    const afterIdx = matrixMatch.index + rawMatrix.length;
    const afterRaw = text.slice(afterIdx).trim();
    const afterText = afterRaw.replace(/^\.?\s*/, '').trim() || null;
    return { prompt, displayMath, isUnderlined: false, afterText };
  }

  // Check for standalone equation introduced by colon:
  const colonMatch = text.match(/(?:function|by|equation|formula)?:\s*([a-zA-Z](?:\([a-zA-Z0-9,\s]+\))?\s*=\s*[^.\n]+?)(?:\s*\.\s*|\s+(?:The|Where|Determine|Calculate|Find|Compute|Then|If)\b|$)/i);
  if (colonMatch && typeof colonMatch.index === 'number') {
    const colonIdx = text.indexOf(':', colonMatch.index);
    const prompt = text.slice(0, colonIdx + 1).trim();
    const rawMath = colonMatch[1].trim();
    const displayMath = convertAsciiMathToLatex(rawMath);
    const afterIdx = colonIdx + 1 + text.slice(colonIdx + 1).indexOf(rawMath) + rawMath.length;
    const afterRaw = text.slice(afterIdx).trim();
    const afterText = afterRaw.replace(/^\.?\s*/, '').trim() || null;
    return { prompt, displayMath, isUnderlined: false, afterText };
  }

  // Check for explicit standalone equation:
  const eqMatch = text.match(/\b([A-Z]\s*=\s*[a-zA-Z\\]+\s*e\^[^.\n]+)/);
  if (eqMatch && typeof eqMatch.index === 'number') {
    const prompt = text.slice(0, eqMatch.index).trim();
    const displayMath = convertAsciiMathToLatex(eqMatch[1].trim());
    const afterRaw = text.slice(eqMatch.index + eqMatch[1].length).trim();
    const afterText = afterRaw.replace(/^\.?\s*/, '').trim() || null;
    return { prompt, displayMath, isUnderlined: false, afterText };
  }

  return { prompt: text, displayMath: null, isUnderlined: false, afterText: null };
}

/**
 * Classifies figures based on both figure description tag and enclosing question text
 */
export function classifyFigure(desc: string, questionText: string): { kind: DiuQuestionFigure['kind']; leftTitle?: string; rightTitle?: string } {
  const combined = `${desc} ${questionText}`.toLowerCase();

  // 1. Isomorphic Graphs (e.g. Graph G and G', or Graph H and I)
  if (
    /isomorphic|isomorphism/i.test(combined) ||
    /\b(?:graph\s*[gh]\s*(?:and|&)\s*graph\s*[gi]'?)\b/i.test(combined) ||
    /\b[gh]\s*(?:and|&)\s*[gi]'\b/i.test(combined)
  ) {
    let leftTitle = "G";
    let rightTitle = "G'";
    if (/\b(?:graph\s*h|h\s+(?:and|&)\s+i)\b/i.test(combined)) {
      leftTitle = "H";
      rightTitle = "I";
    }
    return { kind: 'isomorphic_graphs', leftTitle, rightTitle };
  }

  // 2. Bipartite Graphs
  if (
    /bipartite/i.test(combined) ||
    /\b(s,\s*t,\s*u,\s*v,\s*w|triangular\s+grid)\b/i.test(combined)
  ) {
    return { kind: 'bipartite_graph' };
  }

  // 3. Minimum Spanning Tree / Weighted Graph (Prim's, Kruskal's, Dijkstra's)
  if (
    /weighted/i.test(combined) ||
    /\b(?:prim|kruskal|dijkstra|shortest\s+path|spanning\s+tree|mst|weight\s+of\s+the\s+tree)\b/i.test(combined) ||
    (/\bA,\s*B,\s*C,\s*D/i.test(desc) && /graph/i.test(desc))
  ) {
    return { kind: 'mst_weighted_graph' };
  }

  // 4. Directed Graph (In-degree & Out-degree)
  if (/directed\s+graph|in-degree|out-degree|fig\s*0?2/i.test(combined)) {
    return { kind: 'directed_graph' };
  }

  // 5. Hamiltonian Graph
  if (/hamilton/i.test(combined)) {
    return { kind: 'hamiltonian_graph' };
  }

  // 6. Eulerian Graph
  if (/euler/i.test(combined)) {
    return { kind: 'eulerian_graph' };
  }

  // 7. AI Game Tree
  if (/game\s+tree|max\s+(?:and|&)\s+min|minimax|alpha-beta/i.test(combined)) {
    return { kind: 'game_tree' };
  }

  // 8. Circuit diagram (Electrical & Electronics)
  if (/circuit|resistor|voltage\s+source|op-amp|pwm|differentiator/i.test(combined)) {
    return { kind: 'circuit_diagram' };
  }

  // 9. Coordinate Plot / ML Curves
  if (/plot|cost\s+function|gradient\s+descent|stopping\s+distance|accuracy/i.test(combined)) {
    return { kind: 'plot_graph' };
  }

  // 10. General Graph / Tree Fallback
  if (/(?:graph|tree|vertices|nodes|adjacency)\b/i.test(combined)) {
    return { kind: 'generic_graph' };
  }

  return { kind: 'generic_figure' };
}

/**
 * Extracts figure tags [Figure: ...] from question row text with automatic synthesis for untagged diagram questions
 */
export function extractFigures(text: string): { cleanedText: string; figures: DiuQuestionFigure[] } {
  const figures: DiuQuestionFigure[] = [];
  const figRegex = /\[\s*(?:Figure|Graph|Diagram|Circuit|Plot)\s*:\s*([^\]]+)\]/gi;
  let match: RegExpExecArray | null;
  let cleaned = text;

  while ((match = figRegex.exec(text)) !== null) {
    const rawTag = match[0];
    const desc = match[1].trim();
    const { kind, leftTitle, rightTitle } = classifyFigure(desc, text);

    figures.push({
      id: `fig-${figures.length + 1}`,
      description: desc,
      rawTag,
      kind,
      leftTitle,
      rightTitle,
    });
  }

  cleaned = cleaned.replace(/\[\s*(?:Figure|Graph|Diagram|Circuit|Plot)\s*:\s*([^\]]+)\]/gi, '').trim();

  // Automatic synthesis for questions where OCR missed the [Figure: ...] tag:
  if (figures.length === 0) {
    if (/isomorphic|isomorphism/i.test(text)) {
      const isHI = /\b(?:h\s+(?:and|&)\s+i|graph\s*h)\b/i.test(text);
      figures.push({
        id: `fig-auto-iso`,
        description: isHI ? 'Graph H and Graph I' : 'Graph G and Graph G\'',
        rawTag: '',
        kind: 'isomorphic_graphs',
        leftTitle: isHI ? 'H' : 'G',
        rightTitle: isHI ? 'I' : "G'",
      });
    } else if (/\bbipartite\b/i.test(text)) {
      figures.push({
        id: `fig-auto-bipartite`,
        description: 'Graph G for Bipartite Testing',
        rawTag: '',
        kind: 'bipartite_graph',
      });
    } else if (/\b(?:prim|kruskal|minimum\s+spanning\s+tree)\b/i.test(text)) {
      figures.push({
        id: `fig-auto-mst`,
        description: 'Weighted Graph for MST',
        rawTag: '',
        kind: 'mst_weighted_graph',
      });
    } else if (/in-degree\s+and\s+out-degree/i.test(text)) {
      figures.push({
        id: `fig-auto-dir`,
        description: 'Directed Graph (Nodes 1 to 6)',
        rawTag: '',
        kind: 'directed_graph',
      });
    } else if (/hamilton\s+circuit/i.test(text)) {
      figures.push({
        id: `fig-auto-hamilton`,
        description: 'Graph A for Hamilton Circuit',
        rawTag: '',
        kind: 'hamiltonian_graph',
      });
    } else if (/euler\s+circuit/i.test(text)) {
      figures.push({
        id: `fig-auto-euler`,
        description: 'Graph B for Euler Circuit',
        rawTag: '',
        kind: 'eulerian_graph',
      });
    }
  }

  return { cleanedText: cleaned, figures };
}

/**
 * Extracts markdown-style tables (with | dividers) embedded inside question row text
 */
export function extractTableData(text: string): { cleanedText: string; tableData: DiuQuestionTableData | null } {
  const lines = text.split('\n');
  const tableLines: string[] = [];
  const otherLines: string[] = [];
  let inTable = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    // A table row line contains at least 1 pipe, with text on both sides
    const isQuestionMarksOnly = /^\|\s*[\d\.\+=x\*×\s]+\s*(?:\|\s*[A-Za-z0-9,\s\(\)\-]+)?$/.test(line);
    const pipeParts = line.split('|').map((s) => s.trim());
    const validCells = pipeParts.filter(Boolean);
    const isPipeRow = line.includes('|') && validCells.length >= 2 && !isQuestionMarksOnly;

    // Check for markdown table divider line e.g. |---|---| or :---:
    const isDividerRow = /^\|?[\s\-:]+(\|[\s\-:]+)+\|?$/.test(line);

    if (isPipeRow || (inTable && isDividerRow)) {
      inTable = true;
      if (!isDividerRow) {
        tableLines.push(line);
      }
    } else {
      if (inTable && tableLines.length > 0) {
        inTable = false;
        otherLines.push(lines[i]);
      } else {
        otherLines.push(lines[i]);
      }
    }
  }

  if (tableLines.length >= 2) {
    const headers = tableLines[0].split('|').map((c) => c.trim()).filter(Boolean);
    const rows = tableLines.slice(1).map((l) => l.split('|').map((c) => c.trim()).filter(Boolean));
    return {
      cleanedText: otherLines.join('\n').trim(),
      tableData: {
        headers,
        rows,
      },
    };
  }

  return { cleanedText: text, tableData: null };
}

/**
 * Extracts marks, CLO, and Level from question line or bullets
 */
export function extractMarksAndClo(text: string): {
  cleanedText: string;
  marks: string;
  clo: string;
  level: string;
} {
  let cleaned = text.trim();
  let marks = '';
  let clo = '';
  let level = '';

  // 1. Bracketed or parenthesized combined token:
  // e.g. [5x1 = 5 | CO1], [2x5 = 10 | CO2], (4 Marks, CO2), [Marks: 4, CO1], [Marks-2+3], [Marks: 5], [5], [2.5]
  const bracketCombined = cleaned.match(
    /(?:\[|\()\s*(?:Marks?\s*[:\-])?\s*([0-9\.\+\=\*x×\s]+?)\s*(?:marks?)?\s*(?:(?:,|\||\/)\s*(CO\s*-?\s*\d+|CLO\s*-?\s*\d+|PLO\s*-?\s*\d+)?\s*(?:(?:,|\||\/)\s*([^\]\)]+))?)?\s*(?:\]|\))\s*$/i
  );
  if (bracketCombined && typeof bracketCombined.index === 'number' && bracketCombined.index > cleaned.length - 140) {
    let rawMarks = bracketCombined[1].trim();
    if (rawMarks.includes('=')) {
      const parts = rawMarks.split('=');
      marks = parts[parts.length - 1].trim();
    } else {
      marks = rawMarks;
    }
    if (bracketCombined[2]) clo = bracketCombined[2].replace(/\s+/g, '');
    if (bracketCombined[3]) level = bracketCombined[3].trim();
    cleaned = cleaned.slice(0, bracketCombined.index).trim();
  }

  // 2. Pipe format at end of line: | 5 | CLO4 (3,5) or | 5
  if (!marks) {
    const pipeMatch = cleaned.match(/\|\s*([0-9\.\+\=x\*×\s]+)\s*(?:\|\s*([A-Za-z0-9,\s\(\)\-]+))?$/i);
    if (pipeMatch) {
      let rawMarks = pipeMatch[1].trim();
      if (rawMarks.includes('=')) {
        const parts = rawMarks.split('=');
        marks = parts[parts.length - 1].trim();
      } else {
        marks = rawMarks;
      }
      if (pipeMatch[2]) {
        const rest = pipeMatch[2].trim();
        const cloMatch = rest.match(/(CLO\s*-?\s*\d+|CO\s*-?\s*\d+|PLO\s*-?\s*\d+(?:,\s*CLO\s*-?\s*\d+)?)/i);
        if (cloMatch) clo = cloMatch[1].replace(/\s+/g, '');
        const lvlMatch = rest.match(/(Level\s*-?\s*\d+|C\s*\(?\d+\)?|\(\d+,\s*\d+\)|\(\d+\))/i);
        if (lvlMatch) level = lvlMatch[1].trim();
      }
      cleaned = cleaned.slice(0, pipeMatch.index).trim();
    }
  }

  // 3. Trailing bracketed Marks: [Marks-2+3], [Marks: 5], [5], [1+1.5+2.5], [02+02+02], [7]
  if (!marks) {
    const marksRegex = /\[\s*(?:Marks\s*[:\-])?\s*([0-9\.\+\=\*x×\s]+)\s*(?:marks)?\s*\]/i;
    const marksFound = cleaned.match(marksRegex);
    if (marksFound && typeof marksFound.index === 'number' && marksFound.index > cleaned.length - 120) {
      marks = marksFound[1].trim();
      cleaned = (cleaned.slice(0, marksFound.index) + ' ' + cleaned.slice(marksFound.index + marksFound[0].length)).trim();
    }
  }

  // 4. Trailing CLO & Level tokens: [CLO-1 Level-2], (CLO1, C3), CO-1 C(3), PLO1,CLO1,C1
  if (!clo) {
    const cloRegex = /(?:\[|\()?\s*(CLO\s*-?\s*\d+|CO\s*-?\s*\d+|PLO\s*-?\s*\d+(?:,\s*CLO\s*-?\s*\d+)?(?:,\s*C\d+)?)\s*(?:,?\s*(Level\s*-?\s*\d+|C\s*\(?\d+\)?))?\s*(?:\]|\))?/i;
    const cloFound = cleaned.match(cloRegex);
    if (cloFound && typeof cloFound.index === 'number' && cloFound.index > cleaned.length - 120) {
      clo = cloFound[1].replace(/\s+/g, '');
      if (cloFound[2]) level = cloFound[2].trim();
      cleaned = (cleaned.slice(0, cloFound.index) + ' ' + cleaned.slice(cloFound.index + cloFound[0].length)).trim();
    }
  }

  // 5. Standalone trailing number AFTER a CLO token (e.g. "PLO1,CLO1,C1 5")
  if (!marks) {
    const trailingNum = cleaned.match(/(?:PLO|CLO|CO)[^0-9]*\s+(\d+)\s*$/i);
    if (trailingNum && typeof trailingNum.index === 'number') {
      marks = trailingNum[1];
      cleaned = cleaned.slice(0, cleaned.lastIndexOf(trailingNum[1])).trim();
    }
  }

  cleaned = cleaned.replace(/\s+[,\|]$/, '').trim();
  return { cleanedText: cleaned, marks, clo, level };
}

function estimateRowHeight(r: DiuQuestionRow): number {
  let rh = 34;
  rh += Math.ceil((r.text.length || 0) / 70) * 18;
  rh += (r.bulletItems?.length || 0) * 22;
  if (r.displayMath) rh += 65;
  if (r.afterText) rh += Math.ceil((r.afterText.length || 0) / 70) * 18;
  if (r.figures && r.figures.length > 0) {
    rh += r.figures.length * 150;
  }
  if (r.tableData) {
    rh += (r.tableData.rows.length + 1) * 28 + 24;
  }
  return Math.max(rh, 38);
}

/**
 * Resolves authentic, high-resolution cropped figure assets for specific questions
 */
export function resolveAuthenticFigureUrl(
  questionId: number | string | undefined,
  mainNum: string,
  subNum: string,
  desc: string
): string | undefined {
  if (!questionId) return undefined;
  const qId = String(questionId);
  const d = desc.toLowerCase();
  const sub = subNum.toLowerCase().replace(/[\(\)\.]/g, '');
  const main = mainNum.replace(/[^0-9]/g, '');

  if (qId === '133') {
    if (d.includes('isomorphic') || (main.includes('2') && sub === 'a')) {
      return '/figures/133/q2a_isomorphic.svg';
    }
    if (d.includes('euler') || (main.includes('3') && sub === 'a')) {
      return '/figures/133/q3a_eulerian.svg';
    }
    if (d.includes('prim') || d.includes('mst') || (main.includes('4') && sub === 'a')) {
      return '/figures/133/q4a_prim_mst.svg';
    }
    if (d.includes('matrix') || (main.includes('4') && sub === 'b')) {
      return '/figures/133/q4b_matrix.svg';
    }
  }

  if (qId === '1501') {
    if (d.includes('isomorphic') || (main.includes('2') && sub === 'a')) {
      return '/figures/1501/q2a_isomorphic.svg';
    }
    if (d.includes('dijkstra') || (main.includes('2') && sub === 'b')) {
      return '/figures/1501/q2b_dijkstra.svg';
    }
    if (d.includes('cube') || (main.includes('3') && sub === 'a')) {
      return '/figures/1501/q3a_cube.svg';
    }
    if (d.includes('bipartite') || (main.includes('3') && sub === 'b')) {
      return '/figures/1501/q3b_bipartite.svg';
    }
    if (d.includes('prim') || d.includes('mst') || (main.includes('4') && sub === 'a')) {
      return '/figures/1501/q4a_prim.svg';
    }
    if (main.includes('4') && sub === 'b') {
      return '/figures/1501/pentagon_1_to_5.svg';
    }
  }

  if (qId === '1507') {
    if (d.includes('isomorphic') || (main.includes('1') && sub === 'c')) {
      return '/figures/1507/q1c.svg';
    }
    if (d.includes('relation') || (main.includes('2') && sub === 'a')) {
      return '/figures/1507/q2a.svg';
    }
    if (d.includes('bipartite') || d.includes('coloring') || (main.includes('3') && sub === 'b')) {
      return '/figures/1507/q3b.svg';
    }
  }

  if (qId === '1951') {
    if (d.includes('directed') || d.includes('fig 02') || (main.includes('1') && sub === 'b')) {
      return '/figures/1951/q1b_directed.svg';
    }
    if (d.includes('bipartite') || d.includes('graph: g') || (main.includes('2') && sub === 'a')) {
      return '/figures/1951/q2a_bipartite.svg';
    }
    if (d.includes('isomorphic') || d.includes('h and i') || (main.includes('2') && sub === 'b')) {
      return '/figures/1951/q2b_isomorphic.svg';
    }
    if (d.includes('hamilton') || d.includes('graph: a') || d.includes('graph a') || (main.includes('2') && (sub.includes('c') || sub.includes('i')))) {
      return '/figures/1951/q2c1_hamilton.svg';
    }
    if (d.includes('euler') || d.includes('graph: b') || d.includes('graph b') || (main.includes('2') && (sub.includes('c') || sub.includes('ii')))) {
      return '/figures/1951/q2c2_euler.svg';
    }
  }

  if (qId === '2023') {
    if (d.includes('location') || (main.includes('1') && sub === 'b')) {
      return '/figures/2023/q1b_location_graph.svg';
    }
    if (d.includes('game') || d.includes('tree') || (main.includes('2') && sub === 'a')) {
      return '/figures/2023/q2a_game_tree.svg';
    }
  }

  if (qId === '2033') {
    if (main.includes('2') && sub === 'a') return '/figures/2033/q2a_circuit.svg';
    if (main.includes('2') && sub === 'b') return '/figures/2033/q2b_circuit.svg';
    if (main.includes('3') && sub === 'a') return '/figures/2033/q3a_circuit.svg';
    if (main.includes('3') && sub === 'b') return '/figures/2033/q3b_circuit.svg';
  }

  if (qId === '2040') {
    if (main.includes('1')) return '/figures/2040/q1.svg';
  }

  if (qId === '1814') {
    if (main.includes('5')) return '/figures/1814/q5.svg';
  }

  if (qId === '1856') {
    if (main.includes('2')) return '/figures/1856/q2.svg';
    if (main.includes('4')) return '/figures/1856/q4.svg';
  }

  if (qId === '1196') {
    if (main.includes('2')) return '/figures/1196/q2.svg';
  }

  if (qId === '671') {
    if (main.includes('2') && (sub === 'a' || d.includes('isomorphic'))) return '/figures/671/q2a.svg';
    if (main.includes('2') && (sub === 'b' || d.includes('euler'))) return '/figures/671/q2b.svg';
    if (main.includes('3') && (sub === 'a' || d.includes('kruskal') || d.includes('spanning'))) return '/figures/671/q3a.svg';
  }

  if (qId === '1094') {
    if (main.includes('2') && (sub === 'a' || d.includes('dijkstra'))) return '/figures/1094/q2a.svg';
    if (main.includes('3') && (sub === 'a' || d.includes('prim') || d.includes('spanning'))) return '/figures/1094/q3a.svg';
    if (main.includes('3') && (sub === 'b' || d.includes('isomorphic'))) return '/figures/1094/q3b.svg';
  }

  if (qId === '1507') {
    if (main.includes('1') && sub === 'c') return '/figures/1507/q1c.svg';
    if (main.includes('2') && sub === 'a') return '/figures/1507/q2a.svg';
    if (main.includes('3') && sub === 'b') return '/figures/1507/q3b.svg';
  }

  // Universal figure resolver for any other question
  if (main && sub) {
    return `/figures/${qId}/q${main}${sub}.svg`;
  }
  if (main) {
    return `/figures/${qId}/q${main}.svg`;
  }

  return undefined;
}

/**
 * Paginates questions across authentic A4 pages
 */
export function paginatePaperGroups(
  groups: DiuQuestionGroup[],
  preamble = ''
): DiuQuestionGroup[][] {
  const preambleHeight = preamble ? Math.ceil(preamble.length / 80) * 18 + 40 : 0;
  const pages: DiuQuestionGroup[][] = [];
  let currentPage: DiuQuestionGroup[] = [];
  let currentHeight = preambleHeight;
  let pageLimit = 710; // Page 1 budget with top university header

  function startNewPage() {
    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
    currentPage = [];
    currentHeight = 0;
    pageLimit = 910; // Page 2+ budget with compact continuation header
  }

  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const groupRows = group.rows;
    if (groupRows.length === 0) continue;

    const rowHeights = groupRows.map(estimateRowHeight);
    const totalGroupHeight = rowHeights.reduce((a, b) => a + b, 0);

    // 1. If entire group fits on current page:
    if (currentHeight + totalGroupHeight <= pageLimit) {
      currentPage.push(group);
      currentHeight += totalGroupHeight;
      continue;
    }

    // 2. If current page is not empty and entire group fits on a clean new page:
    if (currentPage.length > 0 && totalGroupHeight <= 910) {
      startNewPage();
      currentPage.push(group);
      currentHeight += totalGroupHeight;
      continue;
    }

    // 3. If group has multiple sub-parts (rows) and exceeds page capacity, split rows cleanly:
    if (groupRows.length > 1) {
      let rIdx = 0;
      let isFirstPageForGroup = true;

      while (rIdx < groupRows.length) {
        const fittingRows: DiuQuestionRow[] = [];
        let fittingHeight = 0;

        while (rIdx < groupRows.length) {
          const rh = rowHeights[rIdx];
          if (fittingRows.length > 0 && currentHeight + fittingHeight + rh > pageLimit) {
            break;
          }
          if (fittingRows.length === 0 && currentHeight + rh > pageLimit && currentPage.length > 0) {
            break;
          }
          fittingRows.push(groupRows[rIdx]);
          fittingHeight += rh;
          rIdx++;
        }

        if (fittingRows.length > 0) {
          currentPage.push({
            mainNum: isFirstPageForGroup ? group.mainNum : `${group.mainNum} (contd)`,
            rows: fittingRows,
          });
          currentHeight += fittingHeight;
          isFirstPageForGroup = false;
        }

        if (rIdx < groupRows.length) {
          startNewPage();
        }
      }
    } else {
      // Single huge row
      if (currentPage.length > 0) {
        startNewPage();
      }
      currentPage.push(group);
      currentHeight += totalGroupHeight;
    }
  }

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages.length > 0 ? pages : [[]];
}

/**
 * Universal 1:1 Parser for Daffodil International University Exam Papers
 */
export function parseDiuExamPaper1to1(
  rawText: string,
  defaults: DiuParserDefaults = {}
): ParsedDiuPaper1to1 {
  // If a 100% 1:1 Gemini Vision scanned paper is available, use it directly
  if (defaults.questionId) {
    const qKey = String(defaults.questionId);
    if (GEMINI_SCANNED_PAPERS[qKey]) {
      return GEMINI_SCANNED_PAPERS[qKey] as ParsedDiuPaper1to1;
    }
  }

  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);

  let university = 'Daffodil International University';
  let faculty = defaults.defaultFaculty || 'Faculty of Science & Information Technology';
  let department = defaults.defaultDept
    ? (defaults.defaultDept.toLowerCase().startsWith('department of') || defaults.defaultDept.toLowerCase().startsWith('faculty of')
        ? defaults.defaultDept
        : `Department of ${defaults.defaultDept}`)
    : '';
  let examTitle = `${defaults.defaultExamType || 'Midterm'} Examination, ${defaults.defaultSemester || 'Spring 2026'}`;
  let courseCode = defaults.defaultCourseCode || '';
  let courseTitle = defaults.defaultCourseName || '';
  let sectionsAndTeachers = '';
  let time = (defaults.defaultExamType || '').toLowerCase().includes('final') ? '2 Hours' : '1 Hour 30 Mins';
  let marks = (defaults.defaultExamType || '').toLowerCase().includes('final') ? '40' : '25';
  let answerAll = 'Answer ALL Questions';
  let instructions =
    '[The figures in the right margin indicate the full marks and corresponding course outcomes. All portions of each question must be answered sequentially.]';

  let qStartIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/^(?:•\s*)?answer\s+(?:all|any)/i.test(line)) {
      answerAll = line.replace(/^[•\-\*]\s*/, '').trim();
      continue;
    }
    if (/^\[(?:the\s+figures|answer\s+all|all\s+questions).*?\]/i.test(line)) {
      instructions = line.trim();
      continue;
    }

    if (/daffodil international university/i.test(line)) {
      university = line;
    } else if (/^faculty of\s+/i.test(line) || /\bfaculty\b/i.test(line)) {
      faculty = line;
    } else if (/^department of\s+/i.test(line) || /^b\.?\s*sc\.?\s+in\s+/i.test(line)) {
      department = line;
    } else if (/(mid[\s-]?term|final|quiz|semester\s+final)\s+(examination|exam)/i.test(line) && !/course/i.test(line)) {
      examTitle = line;
    } else if (/course code:/i.test(line)) {
      const codeMatch = line.match(/course code:\s*([^,;]+?)(?:[,;]|\s{2,}|\s+course title:|$)(?:\s*course title:\s*(.+))?/i);
      if (codeMatch) {
        courseCode = codeMatch[1].trim();
        if (codeMatch[2]) courseTitle = codeMatch[2].trim();
      }
    } else if (/course title:/i.test(line)) {
      courseTitle = line.replace(/course title:\s*/i, '').trim();
    } else if (/(sections?\s*(&|and)?\s*teachers?|teacher(?:'s)?\s*initial|batch:|level-term:|level\s*:\s*\d+)/i.test(line)) {
      if (!sectionsAndTeachers) {
        sectionsAndTeachers = line;
      } else {
        sectionsAndTeachers += '; ' + line;
      }
    } else if (/^(?:full\s*)?marks:\s*(\d+)/i.test(line) || /time:.*?marks:\s*(\d+)/i.test(line)) {
      const mMatch = line.match(/(?:full\s*)?marks:\s*(\d+)/i);
      if (mMatch) marks = mMatch[1];
      const tMatch = line.match(/time:\s*([^,\n;]+?)(?:\s+(?:full\s*)?marks:|$)/i);
      if (tMatch) time = tMatch[1].trim();
    } else if (/^time:\s*([^,\n;]+)/i.test(line)) {
      time = line.replace(/^time:\s*/i, '').trim();
    }

    // Detect Question 1 start:
    const isQ1 = /^(?:Q(?:uestion)?[\s\.\-_]*1[:\.\s]|1[\.\:\)]\s*(?:\([a-zA-Z0-9]\)|[a-zA-Z0-9][\)\.]|[a-zA-Z0-9]\b)|1[\.\:\)]\s*|১[\.\।\:\)]\s*)/i.test(line);
    if (isQ1) {
      qStartIndex = i;
      break;
    }
  }

  // Preamble extraction (case study / scenario preceding Question 1)
  let preamble = '';
  if (qStartIndex > 0) {
    const preambleLines = [];
    for (let i = 0; i < qStartIndex; i++) {
      const l = lines[i];
      if (/daffodil|faculty|department|examination|course|section|teacher|time:|marks:|answer\s+all|\[the\s+figures|level\s*:|batch\s*:|\[all\s+portions/i.test(l)) {
        continue;
      }
      preambleLines.push(l);
    }
    if (preambleLines.length > 0) {
      preamble = preambleLines.join('\n');
    }
  }

  // Parse into groups and rows
  const questionLines = qStartIndex >= 0 ? lines.slice(qStartIndex) : [];
  const groups: DiuQuestionGroup[] = [];
  let currentGroup: DiuQuestionGroup | null = null;
  let currentRow: DiuQuestionRow | null = null;
  let lastGroupNum = 0;

  for (let i = 0; i < questionLines.length; i++) {
    const line = questionLines[i];

    // Skip closing exam greetings / blessings
    if (/^(?:allah\s*hafez|best\s*of\s*luck|good\s*luck|all\s*the\s*best|the\s*end|end\s*of\s*(?:paper|examination))[\s!.]*$/i.test(line)) {
      continue;
    }

    const mainMatch = line.match(/^(?:Q(?:uestion)?\.?\s*(\d+|[১-৯])[:\.]?|(\d+|[১-৯])[\.\:\)])\s*(?:\(([a-zA-Z0-9ক-হ]{1,2})\)|([a-zA-Z0-9ক-হ]{1,2})\)|([a-zA-Z0-9ক-হ]{1,2})\.)?\s*(.*)/i);
    const standaloneSub = line.match(/^(?:\(([a-zA-Z0-9ক-হ]{1,2})\)|([a-zA-Z0-9ক-হ]{1,2})\)|([a-zA-Z0-9ক-হ]{1,2})\.)\s+(.*)/i);
    const bulletMatch = line.match(/^(?:\(([ivx]+|\d+|[১-৯]+)\)|([ivx]+|\d+|[১-৯]+)\)|([ivx]+|\d+|[১-৯]+)\.|[•◆\-])\s*(.*)/i);

    let isRealMain = false;
    let mainNumVal = 0;
    if (mainMatch) {
      const bMap: Record<string, string> = { '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
      const rawNum = mainMatch[1] || mainMatch[2];
      const parsedDigits = rawNum.replace(/[১-৯]/g, (d) => bMap[d] || d);
      mainNumVal = parseInt(parsedDigits, 10);
      if (lastGroupNum === 0 && mainNumVal === 1) {
        isRealMain = true;
      } else if (mainNumVal === lastGroupNum + 1) {
        isRealMain = true;
      } else if (mainNumVal === lastGroupNum && (mainMatch[3] || mainMatch[4] || mainMatch[5])) {
        // Subpart in same group: e.g. "1. b)" after "1. a)"
        isRealMain = false;
      }
    }

    if (isRealMain && mainMatch) {
      lastGroupNum = mainNumVal;
      const qNum = `${mainNumVal}.`;
      const subRaw = mainMatch[3] || mainMatch[4] || mainMatch[5] || '';
      const subNum = subRaw ? `(${subRaw.toLowerCase()})` : '';
      let rest = mainMatch[6] || '';

      currentGroup = {
        mainNum: qNum,
        rows: [],
      };
      groups.push(currentGroup);

      if (!subNum && !rest.trim()) {
        currentRow = null;
        continue;
      }

      const { cleanedText, marks: rMarks, clo, level } = extractMarksAndClo(rest);
      currentRow = {
        subNum,
        text: cleanedText,
        bulletItems: [],
        displayMath: null,
        displayMathUnderline: false,
        afterText: null,
        marks: rMarks,
        clo,
        level,
        figures: [],
        tableData: null,
      };
      currentGroup.rows.push(currentRow);
    } else if (mainMatch && mainNumVal === lastGroupNum && (mainMatch[3] || mainMatch[4] || mainMatch[5])) {
      // Subpart on same question number e.g. "1. b)"
      const subRaw = mainMatch[3] || mainMatch[4] || mainMatch[5] || '';
      const subNum = subRaw ? `(${subRaw.toLowerCase()})` : '';
      let rest = mainMatch[6] || '';

      const { cleanedText, marks: rMarks, clo, level } = extractMarksAndClo(rest);
      currentRow = {
        subNum,
        text: cleanedText,
        bulletItems: [],
        displayMath: null,
        displayMathUnderline: false,
        afterText: null,
        marks: rMarks,
        clo,
        level,
        figures: [],
        tableData: null,
      };
      if (currentGroup) currentGroup.rows.push(currentRow);
    } else if (standaloneSub && currentGroup && (!bulletMatch || /^[a-g][\)\.]/i.test(line) || /^\([a-g]\)/i.test(line))) {
      // Standalone subpart e.g. "(b)", "b)"
      const subRaw = standaloneSub[1] || standaloneSub[2] || standaloneSub[3] || '';
      const subNum = subRaw ? `(${subRaw.toLowerCase()})` : '';
      let rest = standaloneSub[4] || '';

      const { cleanedText, marks: rMarks, clo, level } = extractMarksAndClo(rest);
      currentRow = {
        subNum,
        text: cleanedText,
        bulletItems: [],
        displayMath: null,
        displayMathUnderline: false,
        afterText: null,
        marks: rMarks,
        clo,
        level,
        figures: [],
        tableData: null,
      };
      currentGroup.rows.push(currentRow);
    } else if (bulletMatch && currentRow) {
      // Internal bullet like (i), (ii)
      const bulletNum = bulletMatch[1] || bulletMatch[2] || bulletMatch[3] || '•';
      const bFormatted = /^[•◆\-]$/.test(bulletNum) ? '•' : `(${bulletNum.replace(/[\(\)\.]/g, '')})`;
      const bText = bulletMatch[4] || '';
      const { cleanedText, marks: bMarks, clo: bClo, level: bLevel } = extractMarksAndClo(bText);
      if (bMarks && !currentRow.marks) currentRow.marks = bMarks;
      if (bClo && !currentRow.clo) {
        currentRow.clo = bClo;
        currentRow.level = bLevel;
      }
      currentRow.bulletItems.push({
        num: bFormatted,
        text: cleanedText,
      });
    } else if (currentRow) {
      // Continuation line: append verbatim to maintain tables, figures and formulas intact
      currentRow.text += (currentRow.text ? '\n' : '') + line;
    } else if (currentGroup && !currentRow) {
      // Main question had no text on first line
      currentRow = {
        subNum: '',
        text: line,
        bulletItems: [],
        displayMath: null,
        displayMathUnderline: false,
        afterText: null,
        marks: '',
        clo: '',
        level: '',
        figures: [],
        tableData: null,
      };
      currentGroup.rows.push(currentRow);
    }
  }

  // Post-process rows for tables, figures, marks, display math & piecewise formulas
  for (const group of groups) {
    for (const row of group.rows) {
      // 1. Extract Embedded Tables FIRST (preserves tabular pipes and numbers intact)
      const tableRes = extractTableData(row.text);
      row.text = tableRes.cleanedText;
      row.tableData = tableRes.tableData;

      // 2. Extract Figures [Figure: ...] from row.text
      const figRes = extractFigures(row.text);
      row.text = figRes.cleanedText;
      row.figures = figRes.figures;

      // Extract figures from bullet items too (e.g. [Figure: Graph: B])
      if (row.bulletItems && row.bulletItems.length > 0) {
        for (const item of row.bulletItems) {
          const itemFigRes = extractFigures(item.text);
          item.text = itemFigRes.cleanedText;
          if (itemFigRes.figures.length > 0) {
            row.figures.push(...itemFigRes.figures);
          }
        }
      }

      // Ensure every figure in the row has a globally unique deterministic id and authentic imageUrl
      if (row.figures && row.figures.length > 0) {
        row.figures.forEach((f, idx) => {
          f.id = `fig-g${group.mainNum || '0'}${row.subNum || ''}-${idx + 1}`;
          const authenticUrl = resolveAuthenticFigureUrl(
            defaults?.questionId,
            group.mainNum,
            row.subNum,
            f.description
          );
          if (authenticUrl) {
            f.imageUrl = authenticUrl;
          }
        });
      }

      // 3. Extract Marks and CLO from trailing question text (if not already extracted)
      const mc = extractMarksAndClo(row.text);
      row.text = mc.cleanedText;
      if (mc.marks && !row.marks) row.marks = mc.marks;
      if (mc.clo && !row.clo) row.clo = mc.clo;
      if (mc.level && !row.level) row.level = mc.level;

      // 4. Piecewise check
      const pw = extractPiecewiseLatex(row.text);
      if (pw.latex) {
        row.text = pw.prompt;
        row.displayMath = pw.latex;
        row.afterText = pw.afterText;
      } else {
        // 5. Display equation check (including matrices)
        const dm = extractDisplayMath(row.text);
        if (dm.displayMath) {
          row.text = dm.prompt;
          row.displayMath = dm.displayMath;
          row.displayMathUnderline = dm.isUnderlined;
          row.afterText = dm.afterText;
        }
      }

      // 5. If row.text starts with a lead bullet (e.g. "i." or "I.") and row has other bullet items,
      // unshift lead bullet into bulletItems so (i), (ii), (iii)... are uniformly aligned!
      const leadBulletMatch = row.text.match(/^(?:([ivx]+|\d+)[\.\)]\s+)(.*)/i);
      if (leadBulletMatch && row.bulletItems && row.bulletItems.length > 0) {
        row.bulletItems.unshift({
          num: `(${leadBulletMatch[1].toLowerCase()})`,
          text: leadBulletMatch[2].trim(),
        });
        row.text = '';
      }

      // Sum marks if sub-bullets have fractional marks (e.g. 2.5 + 2.5 = 5)
      if (row.bulletItems && row.bulletItems.length > 0) {
        const bulletMarksSum = row.bulletItems.reduce((acc, item) => {
          const m = item.text.match(/(?:\[|\()\s*([0-9\.]+)\s*(?:marks?)?\s*(?:\]|\))\s*$/i);
          return acc + (m ? parseFloat(m[1]) : 0);
        }, 0);
        if (bulletMarksSum > 0 && (!row.marks || parseFloat(row.marks) < bulletMarksSum)) {
          row.marks = String(bulletMarksSum);
        }
      }
    }
  }

  // Calculate authentic multi-page layout
  const pages = paginatePaperGroups(groups, preamble);

  return {
    header: {
      university,
      faculty,
      department,
      examTitle,
      courseCode,
      courseTitle,
      sectionsAndTeachers,
      time,
      marks,
      answerAll,
      instructions,
    },
    preamble,
    groups,
    pages,
  };
}
