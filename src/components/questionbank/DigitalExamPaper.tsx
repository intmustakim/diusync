"use client";

import { useState, useEffect, useMemo, ReactNode } from "react";
import { Loader2, Sparkles } from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { renderAuthenticVectorFigure } from "./DigitalQuestionFigures";
import {
  parseDiuExamPaper1to1,
  convertAsciiMathToLatex,
  ParsedDiuPaper1to1,
  DiuQuestionGroup,
  DiuQuestionFigure,
  DiuQuestionTableData,
} from "@/lib/digital-question-parser";
import { GEMINI_SCANNED_PAPERS } from "@/lib/gemini-scanned-papers-data";

interface DigitalExamPaperProps {
  rawText: string;
  questionId?: number | string;
  defaultCourseName?: string;
  defaultExamType?: string;
  defaultSemester?: string;
  defaultDept?: string;
  defaultCourseCode?: string;
}

/**
 * Safely renders a KaTeX formula to an HTML string
 */
function renderKatex(latex: string, displayMode = false): string {
  try {
    const clean = (latex || '')
      .trim()
      .replace(/^\$\$([\s\S]*)\$\$$/, '$1')
      .replace(/^\$([\s\S]*)\$$/, '$1')
      .trim();
    return katex.renderToString(clean, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return latex;
  }
}

/**
 * Formats question body text strictly preserving English spaces
 * Only actual math formulas & symbols are parsed to KaTeX
 */
function FormattedQuestionText({ text }: { text: string }) {
  const elements = useMemo(() => {
    if (!text) return null;

    // 1. Support LaTeX inline $...$ and display $$...$$ from Gemini Vision
    if (text.includes('$')) {
      const parts: ReactNode[] = [];
      const regex = /(\$\$[\s\S]*?\$\$|\$[^\$\n]+\$)/g;
      let last = 0;
      let m: RegExpExecArray | null;

      while ((m = regex.exec(text)) !== null) {
        if (m.index > last) {
          parts.push(
            <span key={`txt-${last}`} className="select-text" style={{ color: "#000000" }}>
              {text.slice(last, m.index)}
            </span>
          );
        }

        const token = m[0];
        const isDisplay = token.startsWith('$$');
        const latex = isDisplay ? token.slice(2, -2).trim() : token.slice(1, -1).trim();
        const html = renderKatex(latex, isDisplay);

        parts.push(
          <span
            key={`katex-${m.index}`}
            className={isDisplay ? "block my-2 text-center" : "inline-flex items-center align-middle px-0.5 select-text font-serif text-[1.08em] font-bold"}
            style={{ color: "#000000" }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );

        last = regex.lastIndex;
      }

      if (last < text.length) {
        parts.push(
          <span key={`txt-${last}`} className="select-text" style={{ color: "#000000" }}>
            {text.slice(last)}
          </span>
        );
      }

      return parts;
    }

    // 2. Fallback ASCII Math tokenization
    const mathRegex =
      /(\(d\^2\s*[a-zA-Z]\)\/\(d[a-zA-Z]\^2\)\s*\+\s*\(d\^2\s*[a-zA-Z]\)\/\(d[a-zA-Z]\^2\)|\bdy\/dx\b|\b[a-zA-Z]\([a-zA-Z0-9,\s]+\)\s*=\s*[^,.\n]+|\b[ySt]\s*=\s*[^,.\n]+|\bx\s*=\s*\\?pi\/[0-9]+|\bx\s*=\s*[0-9]+|\bn\^th\b|\bphi\b|\bpi\b|\b[fhug]\([a-zA-Z0-9,\s]+\)|\b[tS]\b(?=\s*,\s*in\s+(?:seconds|meters))|[∧∨¬→↔∃∀∅]|\b[pqr]\s*[∧∨]\s*[pqr]\b|\b[A-Za-z]\s*=\s*\[\s*\[[0-9\s,\.\-]+\][\s\S]*?\]\s*\])/g;

    const tokens: ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = mathRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(
          <span key={`txt-${lastIndex}`} className="select-text" style={{ color: "#000000" }}>
            {text.slice(lastIndex, match.index)}
          </span>
        );
      }

      const rawMath = match[0];
      let latex: string;
      if (rawMath.includes("n^th")) {
        latex = "n^{\\text{th}}";
      } else if (rawMath === "phi") {
        latex = "\\varphi";
      } else if (rawMath === "pi") {
        latex = "\\pi";
      } else if (rawMath === "dy/dx") {
        latex = "\\frac{dy}{dx}";
      } else if (rawMath === "S" || rawMath === "t") {
        latex = rawMath;
      } else {
        latex = convertAsciiMathToLatex(rawMath.trim());
      }

      const html = renderKatex(latex, false);
      tokens.push(
        <span
          key={`math-${match.index}`}
          className="inline-flex items-center align-middle px-0.5 select-text font-serif text-[1.12em] font-bold"
          style={{ color: "#000000", fontWeight: 700 }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );

      lastIndex = mathRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      tokens.push(
        <span key={`txt-${lastIndex}`} className="select-text" style={{ color: "#000000" }}>
          {text.slice(lastIndex)}
        </span>
      );
    }

    return tokens;
  }, [text]);

  return (
    <span className="leading-[1.38] text-[11px] font-serif whitespace-pre-line" style={{ color: "#000000" }}>
      {elements}
    </span>
  );
}

/**
 * Renders embedded markdown tables (e.g. Road Network Data, truth tables, cost tables)
 */
function DiuEmbeddedTable({ tableData }: { tableData: DiuQuestionTableData }) {
  return (
    <div className="my-2.5 overflow-x-auto flex justify-center">
      <table
        className="text-[10.5px] font-serif text-left border-collapse"
        style={{
          border: "1.2px solid #000000",
          backgroundColor: "#ffffff",
          color: "#000000",
        }}
      >
        <thead>
          <tr style={{ backgroundColor: "#f3f4f6" }}>
            {tableData.headers.map((h, i) => (
              <th
                key={i}
                className="px-2.5 py-1 font-bold border border-black text-center"
                style={{ border: "1px solid #000000" }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tableData.rows.map((row, rIdx) => (
            <tr key={rIdx} style={{ backgroundColor: "#ffffff" }}>
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className="px-2.5 py-1 border border-black align-middle"
                  style={{
                    border: "1px solid #000000",
                    textAlign: cell.length <= 4 ? "center" : "left",
                  }}
                >
                  <FormattedQuestionText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Renders vector SVG diagrams for Graph and Tree figures
 */
function DiuQuestionFigureRenderer({
  figure,
  questionId,
}: {
  figure: DiuQuestionFigure;
  questionId?: number | string;
}) {
  return renderAuthenticVectorFigure(figure, questionId);
}

function DiuQuestionTable({
  groups,
  questionId,
}: {
  groups: DiuQuestionGroup[];
  questionId?: number | string;
}) {
  return (
    <div className="w-full mt-1.5 flex-1">
      <table
        className="w-full text-left"
        style={{
          width: "100%",
          borderCollapse: "collapse",
          border: "1.5px solid #000000",
          tableLayout: "fixed",
          backgroundColor: "#ffffff",
          color: "#000000",
        }}
      >
        <colgroup>
          <col style={{ width: "32px" }} />
          <col style={{ width: "32px" }} />
          <col style={{ width: "auto" }} />
          <col style={{ width: "38px" }} />
          <col style={{ width: "52px" }} />
        </colgroup>
        <tbody>
          {groups.map((group, gIdx) => {
            const rowCount = group.rows.length;

            return group.rows.map((row, rIdx) => {
              const isFirstInGroup = rIdx === 0;
              const isLastInGroup = rIdx === rowCount - 1;

              return (
                <tr
                  key={`${gIdx}-${rIdx}`}
                  style={{
                    backgroundColor: "#ffffff",
                    color: "#000000",
                  }}
                >
                  {/* Column 1: Main Question Number (e.g. 1., 2., 3., 4.) */}
                  <td
                    className="text-center font-bold text-[11.5px] align-top px-1"
                    style={{
                      width: "32px",
                      borderLeft: "1.2px solid #000000",
                      borderRight: "1.2px solid #000000",
                      borderBottom: isLastInGroup ? "1.2px solid #000000" : "none",
                      verticalAlign: "top",
                      backgroundColor: "#ffffff",
                      color: "#000000",
                      paddingTop: "8px",
                      paddingBottom: "8px",
                    }}
                  >
                    {isFirstInGroup ? group.mainNum : "\u00A0"}
                  </td>

                  {/* Column 2: Sub-part indicator (e.g. (a), (b), (c) or blank) */}
                  <td
                    className="font-bold italic text-[11px] align-top text-center px-0.5"
                    style={{
                      width: "32px",
                      borderLeft: "1.2px solid #000000",
                      borderRight: "1.2px solid #000000",
                      borderBottom: "1.2px solid #000000",
                      verticalAlign: "top",
                      backgroundColor: "#ffffff",
                      color: "#000000",
                      paddingTop: "8px",
                      paddingBottom: "8px",
                    }}
                  >
                    {row.subNum || "\u00A0"}
                  </td>

                  {/* Column 3: Question Prompt, Math Formulas, Figures & Tables (Fluid) */}
                  <td
                    className="align-top"
                    style={{
                      borderLeft: "1.2px solid #000000",
                      borderRight: "1.2px solid #000000",
                      borderBottom: "1.2px solid #000000",
                      verticalAlign: "top",
                      backgroundColor: "#ffffff",
                      color: "#000000",
                      wordBreak: "normal",
                      paddingTop: "6px",
                      paddingBottom: "8px",
                      paddingLeft: "12px",
                      paddingRight: "12px",
                    }}
                  >
                    <div className="space-y-1 pb-0.5">
                      {/* Question prompt text */}
                      {row.text && <FormattedQuestionText text={row.text} />}

                      {/* Bullet Items like (i) Injective Function */}
                      {row.bulletItems && row.bulletItems.length > 0 && (
                        <div className="pl-2 space-y-1 my-1">
                          {row.bulletItems.map((item, bIdx) => (
                            <div
                              key={bIdx}
                              className="flex items-start gap-1.5 text-[11px]"
                            >
                              <span
                                className="font-semibold min-w-4"
                                style={{ color: "#000000" }}
                              >
                                {item.num}
                              </span>
                              <FormattedQuestionText text={item.text} />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Centered Display Math (Fractions, Matrices, Piecewise Cases) */}
                      {row.displayMath && (
                        <div
                          className="my-2 text-center"
                          style={{
                            margin: "6px 0",
                            color: "#000000",
                            background: "none",
                            border: "none",
                          }}
                          dangerouslySetInnerHTML={{
                            __html: renderKatex(row.displayMath, true),
                          }}
                        />
                      )}

                      {/* Embedded Sub-Tables (e.g. Road Network Data, truth tables) */}
                      {row.tableData && <DiuEmbeddedTable tableData={row.tableData} />}

                      {/* Diagrams / Figures (e.g. Isomorphic Graphs, Prim's Weighted Graph, etc.) */}
                      {row.figures && row.figures.length > 0 && (
                        <div className="flex flex-wrap items-center justify-center gap-6 my-1">
                          {row.figures.map((fig, fIdx) => (
                            <DiuQuestionFigureRenderer key={`${row.subNum || 'sub'}-${fIdx}-${fig.id}`} figure={fig} questionId={questionId} />
                          ))}
                        </div>
                      )}

                      {/* Continuation / After text */}
                      {row.afterText && (
                        <div className="mt-1 pb-0.5">
                          <FormattedQuestionText text={row.afterText} />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Column 4: Marks Column (e.g. [2], [3], [5], [4]) */}
                  <td
                    className="text-center font-bold text-[11px] px-0.5 align-top"
                    style={{
                      width: "38px",
                      borderLeft: "1.2px solid #000000",
                      borderRight: "1.2px solid #000000",
                      borderBottom: "1.2px solid #000000",
                      verticalAlign: "top",
                      backgroundColor: "#ffffff",
                      color: "#000000",
                      paddingTop: "8px",
                      paddingBottom: "8px",
                    }}
                  >
                    {row.marks ? `[${row.marks}]` : "\u00A0"}
                  </td>

                  {/* Column 5: CLO / Level Column (e.g. CLO1 Level-2) */}
                  <td
                    className="text-center px-0.5 align-top"
                    style={{
                      width: "52px",
                      borderLeft: "1.2px solid #000000",
                      borderRight: "1.2px solid #000000",
                      borderBottom: "1.2px solid #000000",
                      verticalAlign: "top",
                      backgroundColor: "#ffffff",
                      color: "#000000",
                      paddingTop: "8px",
                      paddingBottom: "8px",
                    }}
                  >
                    {row.clo ? (
                      <div className="leading-tight">
                        <div
                          className="font-bold text-[10px]"
                          style={{ color: "#000000" }}
                        >
                          {row.clo}
                        </div>
                        {row.level && (
                          <div
                            className="text-[9px] italic font-semibold"
                            style={{ color: "#000000" }}
                          >
                            {row.level}
                          </div>
                        )}
                      </div>
                    ) : (
                      "\u00A0"
                    )}
                  </td>
                </tr>
              );
            });
          })}
        </tbody>
      </table>
    </div>
  );
}

export function DigitalExamPaper({
  rawText,
  questionId,
  defaultCourseName,
  defaultExamType,
  defaultSemester,
  defaultDept,
  defaultCourseCode,
}: DigitalExamPaperProps) {
  const [dynamicPaper, setDynamicPaper] = useState<ParsedDiuPaper1to1 | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    setDynamicPaper(null);
    setIsScanning(false);
    if (!questionId) return;
    const qKey = String(questionId);
    if (GEMINI_SCANNED_PAPERS && GEMINI_SCANNED_PAPERS[qKey]) return;

    let isMounted = true;
    let pollCount = 0;
    const maxPolls = 15;
    let timeoutId: NodeJS.Timeout;

    const checkPaper = () => {
      fetch(`/api/questionbank/paper?id=${encodeURIComponent(qKey)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!isMounted) return;
          if (data?.paper) {
            setDynamicPaper(data.paper);
            setIsScanning(false);
          } else if (data?.scanning) {
            setIsScanning(true);
            if (pollCount < maxPolls) {
              pollCount++;
              timeoutId = setTimeout(checkPaper, 3000);
            } else {
              setIsScanning(false);
            }
          }
        })
        .catch(() => {
          if (isMounted) setIsScanning(false);
        });
    };

    checkPaper();

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [questionId, rawText]);

  const staticPaper: ParsedDiuPaper1to1 = useMemo(() => {
    return parseDiuExamPaper1to1(rawText, {
      questionId,
      defaultCourseName,
      defaultExamType,
      defaultSemester,
      defaultDept,
      defaultCourseCode,
    });
  }, [rawText, questionId, defaultCourseName, defaultExamType, defaultSemester, defaultDept, defaultCourseCode]);

  const scannedPaper =
    questionId && GEMINI_SCANNED_PAPERS && GEMINI_SCANNED_PAPERS[String(questionId)]
      ? GEMINI_SCANNED_PAPERS[String(questionId)]
      : null;

  const paper: ParsedDiuPaper1to1 = (dynamicPaper || scannedPaper || staticPaper) as ParsedDiuPaper1to1;

  const courseTitle =
    defaultCourseName || paper.header.courseTitle || "Examination Paper";
  const courseCode = paper.header.courseCode || defaultCourseCode || "";
  const examTitle =
    paper.header.examTitle ||
    `${defaultExamType || "Midterm"} Examination, ${defaultSemester || "Spring 2026"}`;
  const department =
    (defaultDept
      ? (defaultDept.toLowerCase().startsWith("department of") || defaultDept.toLowerCase().startsWith("faculty of")
          ? defaultDept
          : `Department of ${defaultDept}`)
      : paper.header.department) || "Daffodil International University";

  const totalPages = Math.max(paper.pages.length, 1);

  if (isScanning && !dynamicPaper && (!rawText || rawText.trim().length < 50)) {
    return (
      <div className="w-full max-w-xl mx-auto my-12 p-8 border border-border/60 rounded-2xl bg-card/60 backdrop-blur-sm text-center flex flex-col items-center gap-4 shadow-sm animate-pulse">
        <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
        <div>
          <h3 className="font-bold text-base text-foreground flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            AI Master Copy Scanning in Progress
          </h3>
          <p className="text-xs text-muted-foreground mt-1.5 max-w-md leading-relaxed">
            Gemini Vision AI is scanning the original PDF pages to transcribe an authentic 1:1 question paper with exact formulas and vector diagrams.
          </p>
        </div>
        <div className="text-[11px] font-mono text-muted-foreground px-3.5 py-1 bg-muted/60 rounded-full border border-border/40">
          Transcribing math formulas & vector figures...
        </div>
      </div>
    );
  }

  return (
    <div
      id="diu-exam-paper-root"
      className="w-full flex flex-col items-center gap-7 py-4"
    >
      {/* Render each authentic A4 page */}
      {paper.pages.map((pageGroups: DiuQuestionGroup[], pageIdx: number) => {
        const pageNum = pageIdx + 1;
        const isFirstPage = pageIdx === 0;

        return (
          <article
            key={`diu-page-${pageNum}`}
            id={totalPages === 1 ? "diu-exam-sheet" : `diu-exam-sheet-page-${pageNum}`}
            className="diu-exam-page w-full select-text print:shadow-none print:m-0 print:p-0 print:border-0"
            data-page-index={pageNum}
            data-total-pages={totalPages}
            style={{
              width: "100%",
              maxWidth: "760px",
              minHeight: "1075px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxSizing: "border-box",
              padding: "28px 32px",
              color: "#000000",
              backgroundColor: "#ffffff",
              fontFamily: '"Times New Roman", Times, "Liberation Serif", serif',
              boxShadow: "0 10px 36px -12px rgba(0, 0, 0, 0.35), 0 2px 6px -1px rgba(0, 0, 0, 0.08)",
              border: "1px solid rgba(0, 0, 0, 0.08)",
              borderRadius: "8px",
              position: "relative",
              margin: "0 auto",
            }}
          >
            {/* Top Section */}
            {isFirstPage ? (
              /* Page 1: Full Authentic DIU Header */
              <div
                className="diu-paper-header text-center mb-1"
                style={{
                  position: "static",
                  background: "transparent",
                  backgroundColor: "transparent",
                  backdropFilter: "none",
                  color: "#000000",
                }}
              >
                {/* Centered DIU Emblem */}
                <div className="flex justify-center mb-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/diu_crest_clean.png"
                    alt="DIU Emblem"
                    className="w-10 h-auto object-contain"
                    style={{ filter: "none" }}
                  />
                </div>

                {/* University Title & Department Lines */}
                <h1
                  className="text-[15px] font-bold tracking-normal uppercase leading-tight"
                  style={{ color: "#000000", margin: "0", background: "none" }}
                >
                  {paper.header.university || "Daffodil International University"}
                </h1>
                <h2
                  className="text-[11.5px] font-bold leading-tight mt-0.5"
                  style={{ color: "#000000", margin: "1px 0 0 0", background: "none" }}
                >
                  {paper.header.faculty || "Faculty of Science & Information Technology"}
                </h2>
                <h3
                  className="text-[11.5px] font-bold leading-tight"
                  style={{ color: "#000000", margin: "1px 0 0 0", background: "none" }}
                >
                  {department}
                </h3>
                <h4
                  className="text-[11.5px] font-bold leading-tight"
                  style={{ color: "#000000", margin: "1px 0 0 0", background: "none" }}
                >
                  {examTitle}
                </h4>
                <p
                  className="text-[11px] font-bold leading-tight mt-0.5"
                  style={{ color: "#000000", margin: "1px 0 0 0", background: "none" }}
                >
                  {courseCode ? `Course Code: ${courseCode}, ` : ""}Course Title: {courseTitle}
                </p>
                {paper.header.sectionsAndTeachers && (
                  <p
                    className="text-[11px] font-bold leading-tight"
                    style={{ color: "#000000", margin: "1px 0 0 0", background: "none" }}
                  >
                    Sections & Teachers: {paper.header.sectionsAndTeachers}
                  </p>
                )}

                {/* Time & Marks Bar */}
                <div
                  className="flex items-center justify-between text-[11px] font-bold"
                  style={{
                    borderBottom: "1.5px solid #000000",
                    color: "#000000",
                    background: "none",
                    marginTop: "8px",
                    paddingBottom: "4px",
                  }}
                >
                  <span>Time: {paper.header.time || "1 Hour 30 Mins"}</span>
                  <span>Marks: {paper.header.marks || "25"}</span>
                </div>

                {/* Instructions */}
                <div className="text-center" style={{ background: "none", marginTop: "8px", marginBottom: "8px" }}>
                  <p className="text-[11px] font-bold" style={{ color: "#000000", margin: "2px 0" }}>
                    {paper.header.answerAll || (
                      <>Answer <span className="underline">ALL</span> Questions</>
                    )}
                  </p>
                  <p
                    className="text-[9.5px] font-bold italic leading-tight mt-1 px-1"
                    style={{ color: "#000000" }}
                  >
                    {paper.header.instructions ||
                      "[The figures in the right margin indicate the full marks and corresponding course outcomes. All portions of each question must be answered sequentially.]"}
                  </p>
                </div>

                {/* Preamble / Context Scenario (if present) */}
                {paper.preamble && (
                  <div
                    className="text-left font-serif text-[10.5px] leading-normal p-2 my-2 bg-black/[0.015] border-l-2 border-black"
                    style={{ color: "#000000", whiteSpace: "pre-line" }}
                  >
                    {paper.preamble}
                  </div>
                )}
              </div>
            ) : (
              /* Page 2+: Compact Authentic DIU Continuation Header */
              <div
                className="diu-continuation-header flex items-center justify-between text-[10.5px] font-bold mb-2 pb-1"
                style={{
                  borderBottom: "1.5px solid #000000",
                  color: "#000000",
                }}
              >
                <span>
                  {courseCode ? `${courseCode}: ` : ""}{courseTitle}
                </span>
                <span>
                  {examTitle} (Page {pageNum} of {totalPages})
                </span>
              </div>
            )}

            {/* Main Question Grid Table for this page */}
            <DiuQuestionTable groups={pageGroups} questionId={questionId} />

            {/* Authentic Page Footer */}
            <div
              className="diu-exam-footer text-center"
              style={{ marginTop: "auto", paddingTop: "8px" }}
            >
              <p
                className="text-[10px] font-bold font-serif"
                style={{ color: "#000000", margin: "0" }}
              >
                Page {pageNum} of {totalPages}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
