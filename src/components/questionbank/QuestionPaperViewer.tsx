"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  Share2,
  Check,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  Moon,
  Search,
  Maximize2,
  Minimize2,
  Headphones,
} from "lucide-react";
import { QuestionDetail, QuestionSummary, Submission } from "@/lib/questionbank";
import { SiteFooter } from "@/components/SiteFooter";
import { DigitalExamPaper } from "@/components/questionbank/DigitalExamPaper";
import { downloadDigitalExamPdf } from "@/lib/download-exam-pdf";
import { AudioRevisionPlayer } from "@/components/audio/AudioRevisionPlayer";
import { generateQuestionBankAudioRevision } from "@/lib/audio-revision";
import "@/app/questionbank/qbank.css";

interface QuestionPaperViewerProps {
  question: QuestionDetail;
  relatedExams?: QuestionSummary[];
  onBack?: () => void;
  initialSubmissionId?: number;
  initialCopy?: number;
  initialCopyCode?: string;
}

export function getCopyCode(sub?: Submission | null, idx: number = 0): string {
  if (sub?.copyCode) return sub.copyCode;
  if (sub?.fileId && sub.fileId.length >= 6) return sub.fileId.slice(0, 6).toLowerCase();
  if (sub?.fileUrl) {
    const match = sub.fileUrl.match(/([a-f0-9]{6})/i);
    if (match) return match[1].toLowerCase();
  }
  return `cp${idx + 1}`.padEnd(6, "0");
}

export function QuestionPaperViewer({
  question,
  relatedExams = [],
  onBack,
  initialSubmissionId,
  initialCopy,
  initialCopyCode,
}: QuestionPaperViewerProps) {
  const submissions = question.submissions || [];

  const resolveInitialSub = () => {
    if (initialCopyCode) {
      const match = submissions.find(
        (s, idx) => getCopyCode(s, idx).toLowerCase() === initialCopyCode.toLowerCase()
      );
      if (match) return match;
      const num = parseInt(initialCopyCode, 10);
      if (!isNaN(num) && num >= 1 && num <= submissions.length) {
        return submissions[num - 1];
      }
    }
    if (typeof initialCopy === "number" && initialCopy >= 1 && initialCopy <= submissions.length) {
      return submissions[initialCopy - 1];
    }
    if (typeof initialSubmissionId === "number") {
      const match = submissions.find((s) => s.id === initialSubmissionId);
      if (match) return match;
    }
    return submissions[0] || null;
  };

  const [activeSubmission, setActiveSubmission] = useState<Submission | null>(
    resolveInitialSub()
  );

  // Synchronize activeSubmission whenever question or requested copy changes
  useEffect(() => {
    setActiveSubmission(resolveInitialSub());
  }, [question.id, initialCopyCode, initialCopy, initialSubmissionId]);
  const [activeTab, setActiveTab] = useState<"pdf" | "text">("pdf");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCopyIndex, setCopiedCopyIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [isPdfDarkMode, setIsPdfDarkMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAudioRevisionOpen, setIsAudioRevisionOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showAllCopies, setShowAllCopies] = useState(false);
  const [showAllOther, setShowAllOther] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  const activeIndex = useMemo(() => {
    if (!activeSubmission) return 0;
    const idx = submissions.findIndex((s) => s.id === activeSubmission.id);
    return idx >= 0 ? idx : 0;
  }, [submissions, activeSubmission]);

  // Sync to localStorage ('diusync-qb-recent') matching reference format
  useEffect(() => {
    if (question?.id && question?.course?.name) {
      try {
        const raw = localStorage.getItem("diusync-qb-recent");
        let list: any[] = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) list = [];

        const currentCourse = question.course.name;
        const currentExam = question.examType?.name || "Exam";
        const currentSem = question.semester?.name || "DIU";
        const currentId = question.id;

        // Filter out existing occurrence of this question
        list = list.filter((r) => {
          if (Array.isArray(r)) return r[3] !== currentId && r[0] !== currentCourse;
          return r.id !== currentId && r.courseName !== currentCourse;
        });

        // Add as tuple [courseName, examType, semester, id]
        list.unshift([currentCourse, currentExam, currentSem, currentId]);
        list = list.slice(0, 8);
        localStorage.setItem("diusync-qb-recent", JSON.stringify(list));
      } catch (e) {
        console.warn("Failed to persist recent question:", e);
      }
    }
  }, [question]);

  // Pre-warm & trigger 1:1 Gemini Vision AI scan in the background as soon as question paper is opened
  useEffect(() => {
    if (question?.id) {
      fetch(`/api/questionbank/paper?id=${encodeURIComponent(question.id)}`).catch(() => {});
    }
  }, [question?.id]);

  // Keep URL path in sync with clean copy code
  useEffect(() => {
    if (typeof window !== "undefined" && submissions.length > 0) {
      const currentIdx = activeIndex >= 0 ? activeIndex : 0;
      const targetSub = activeSubmission || submissions[0];
      const code = getCopyCode(targetSub, currentIdx);
      const expectedPath = `/questionbank/${question.id}/${code}`;
      if (window.location.pathname !== expectedPath) {
        window.history.replaceState(null, "", expectedPath);
      }
    }
  }, [submissions.length, activeIndex, question.id, activeSubmission]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const getShareUrl = (sub: Submission | null, idx: number) => {
    if (typeof window === "undefined") return "";
    const code = getCopyCode(sub, idx);
    return `${window.location.origin}/questionbank/${question.id}/${code}`;
  };

  const handleSelectSubmission = (sub: Submission, index: number) => {
    setActiveSubmission(sub);
    if (!sub.text && activeTab === "text") {
      setActiveTab("pdf");
    }
    if (typeof window !== "undefined") {
      const code = getCopyCode(sub, index);
      const newPath = `/questionbank/${question.id}/${code}`;
      window.history.replaceState(null, "", newPath);
    }
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      const currentIdx = activeIndex >= 0 ? activeIndex : 0;
      const shareUrl = getShareUrl(activeSubmission, currentIdx);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(shareUrl);
      }
      setCopiedLink(true);
      showToast("Link copied to clipboard");
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCopySpecificCopyLink = (e: React.MouseEvent, copyIdx: number) => {
    e.stopPropagation();
    if (typeof window !== "undefined") {
      const targetSub = submissions[copyIdx];
      const shareUrl = getShareUrl(targetSub, copyIdx);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(shareUrl);
      }
      setCopiedCopyIndex(copyIdx);
      showToast(`Copy ${copyIdx + 1} link copied`);
      setTimeout(() => setCopiedCopyIndex(null), 2000);
    }
  };

  const pdfFileId = useMemo(() => {
    if (activeSubmission?.fileId) return activeSubmission.fileId;
    if (activeSubmission?.fileUrl) {
      const match = activeSubmission.fileUrl.match(
        /([a-f0-9]{8})-?([a-f0-9]{4})-?([a-f0-9]{4})-?([a-f0-9]{4})-?([a-f0-9]{12})/i
      );
      if (match) return (match[1] + match[2]).toLowerCase();
    }
    return "";
  }, [activeSubmission]);

  const pdfFileUrl = useMemo(() => {
    if (activeSubmission?.cleanFileUrl) {
      return activeSubmission.cleanFileUrl;
    }
    if (activeSubmission?.fileUrl) {
      return `/api/questionbank/pdf-proxy?url=${encodeURIComponent(activeSubmission.fileUrl)}`;
    }
    if (activeSubmission?.fileId) {
      return `/api/questionbank/file/${activeSubmission.fileId}.pdf`;
    }
    if (question?.id) {
      return `/api/questionbank/file/${question.id}.pdf`;
    }
    return "";
  }, [activeSubmission?.cleanFileUrl, activeSubmission?.fileUrl, activeSubmission?.fileId, question?.id]);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;

    if (!document.fullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen();
        setIsFullscreen(true);
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  // Parsed Questions from Text
  const parsedQuestions = useMemo(() => {
    if (!activeSubmission?.text) return [];
    const lines = activeSubmission.text.split("\n").filter((l) => l.trim());
    const items: { num: string; text: string; marks: number }[] = [];

    let currentNum = "1";
    let currentText = "";
    let currentMarks = 4;

    lines.forEach((line, idx) => {
      const qMatch = line.match(/^(\d+[a-z]?|[a-z]\))\s*[:.]?\s*(.+)/i);
      if (qMatch) {
        if (currentText.trim()) {
          items.push({ num: currentNum, text: currentText.trim(), marks: currentMarks });
        }
        currentNum = qMatch[1];
        currentText = qMatch[2] || "";
        const markMatch = line.match(/\[?(\d+)\s*(?:marks?|pts?)\]?/i);
        currentMarks = markMatch ? parseInt(markMatch[1], 10) : 4;
      } else {
        currentText += (currentText ? " " : "") + line;
      }
    });

    if (currentText.trim()) {
      items.push({ num: currentNum, text: currentText.trim(), marks: currentMarks });
    }

    return items;
  }, [activeSubmission?.text]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return parsedQuestions;
    return parsedQuestions.filter(
      (item) =>
        item.num.toLowerCase().includes(q) || item.text.toLowerCase().includes(q)
    );
  }, [parsedQuestions, searchQuery]);

  const audioRevisionPayload = useMemo(() => {
    return generateQuestionBankAudioRevision({
      id: question.id,
      courseName: question.course?.name,
      courseCode: question.department?.name || "DIU",
      examType: question.examType?.name,
      semester: question.semester?.name,
      department: question.department?.name,
      rawText: activeSubmission?.text,
      questions: parsedQuestions,
    });
  }, [question, activeSubmission, parsedQuestions]);

  return (
    <div className="qb-wrap">
      <main className="qb-w" id="top">
        {/* =========================================================================
            1. BREADCRUMB
            ========================================================================= */}
        <nav className="qb-bc" aria-label="Breadcrumb">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="bk"
              aria-label="Back to question bank"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/questionbank"
              className="bk"
              aria-label="Back to question bank"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
          )}
          <Link href="/questionbank">Question bank</Link>
          <i>/</i>
          <span className="dp2">{question.department?.shortName || "DIU"}</span>
          <i>/</i>
          <b>{question.course?.name}</b>
        </nav>

        {/* =========================================================================
            2. PAPER HEADER & ACTION BUTTONS
            ========================================================================= */}
        <div className="qb-pt">
          <div className="qb-tt">
            <span className="qb-av">
              {question.course?.name?.charAt(0) || "D"}
            </span>
            <div>
              <h1>{question.course?.name}</h1>
              <div className="qb-mm">
                <span className="qb-bd">
                  {question.examType?.name || "Exam"}
                </span>
                <b>{question.semester?.name || "Term"}</b>
                <span>{question.department?.name}</span>
              </div>
            </div>
          </div>

          {/* Top Actions */}
          <div className="qb-ac">
            {/* 5-Min Commute Audio Revision Button */}
            <button
              type="button"
              className="qb-btn au"
              id="au"
              aria-haspopup="dialog"
              onClick={() => setIsAudioRevisionOpen(true)}
              title="Listen to 5-minute Commute Audio Revision"
            >
              <Headphones className="w-4 h-4" />
              <span>Audio revision</span>
              <span className="mn">5 min</span>
            </button>

            <button
              type="button"
              className="qb-btn"
              id="sh"
              onClick={handleShare}
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span className="text-emerald-500">Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </>
              )}
            </button>

            {pdfFileUrl && (
              <a
                className="qb-btn"
                id="ot"
                href={pdfFileUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open in tab</span>
              </a>
            )}

            {activeTab === "text" ? (
              <button
                type="button"
                className="qb-btn p"
                id="dl"
                onClick={async () => {
                  try {
                    showToast("Generating A4 PDF...");
                    const ok = await downloadDigitalExamPdf(
                      "diu-exam-paper-root",
                      `${question.course?.name || "exam"}-${question.examType?.name || "paper"}-Digital.pdf`
                    );
                    if (ok) {
                      showToast("PDF downloaded successfully!");
                    } else {
                      showToast("Failed to generate PDF. Please try again.");
                    }
                  } catch (err) {
                    console.error("PDF download error:", err);
                    showToast("Failed to generate PDF. Please try again.");
                  }
                }}
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
            ) : pdfFileUrl ? (
              <a
                className="qb-btn p"
                id="dl"
                href={pdfFileUrl}
                download={`${question.course?.name || "exam"}-${question.examType?.name || "paper"}.pdf`}
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </a>
            ) : (
              <button
                type="button"
                className="qb-btn p"
                onClick={() => showToast("PDF is processing...")}
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
            )}
          </div>
        </div>

        {/* =========================================================================
            3. MAIN VIEWER & SIDEBAR LAYOUT
            ========================================================================= */}
        <div className="qb-lay">
          {/* Left Column: PDF / Questions Stage */}
          <div className="qb-vcol">
            {/* Stage Controls Sub-bar */}
            <div className="qb-vb">
              <div className="qb-who">
                <span className="qb-bd" id="wh">
                  {activeSubmission?.batch
                    ? `Batch ${activeSubmission.batch}`
                    : `Copy ${activeIndex + 1}`}
                </span>
                <span>Shared by DIU Sync</span>
              </div>

              {/* In-question Search Input */}
              <label className="qb-fl">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                  id="sq"
                  type="text"
                  placeholder="Search in questions"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.trim() && activeTab !== "text") {
                      setActiveTab("text");
                    }
                  }}
                  aria-label="Search in questions"
                />
              </label>

              {/* Segmented Mode Selector: PDF vs Questions */}
              <div className="qb-seg" id="md" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "pdf"}
                  onClick={() => setActiveTab("pdf")}
                >
                  PDF
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "text"}
                  onClick={() => setActiveTab("text")}
                >
                  Questions
                </button>
              </div>
            </div>

            {/* Viewer Stage */}
            <div
              className={`qb-stg ${isPdfDarkMode ? "qb-night" : ""}`}
              id="stg"
              ref={stageRef}
            >
              {/* Stage Top Bar */}
              <div className="qb-sh2">
                <b id="st">
                  {question.course?.name}, {question.examType?.name}
                </b>
                <div>
                  {activeTab === "text" && (
                    <button
                      type="button"
                      className="qb-btn"
                      onClick={async () => {
                        try {
                          showToast("Generating A4 PDF...");
                          const ok = await downloadDigitalExamPdf(
                            "diu-exam-paper-root",
                            `${question.course?.name || "exam"}-${question.examType?.name || "paper"}-Digital.pdf`
                          );
                          if (ok) {
                            showToast("PDF downloaded successfully!");
                          } else {
                            showToast("Failed to generate PDF. Please try again.");
                          }
                        } catch (err) {
                          console.error("PDF download error:", err);
                          showToast("Failed to generate PDF. Please try again.");
                        }
                      }}
                      title="Download clean digital PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="qb-btn"
                    id="nm"
                    aria-pressed={isPdfDarkMode}
                    onClick={() => setIsPdfDarkMode(!isPdfDarkMode)}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Night mode</span>
                  </button>

                  <button
                    type="button"
                    className="qb-btn"
                    id="fs"
                    onClick={toggleFullscreen}
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5" />
                        <span>Exit Fullscreen</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Fullscreen</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Stage Content Container */}
              <div className="qb-sc2" id="sc2">
                {activeTab === "pdf" ? (
                  <div id="pdfv" className="qb-pdf">
                    <div className="qb-pp" id="pp">
                      {pdfFileUrl ? (
                        <iframe
                          src={`${pdfFileUrl}#toolbar=0&navpanes=0`}
                          title="Question paper PDF"
                        />
                      ) : (
                        <div className="p-8 text-center text-muted-foreground">
                          <h4>{question.course?.name}</h4>
                          <p>
                            {question.examType?.name} · {question.semester?.name}
                          </p>
                          <p className="mt-4 text-xs font-semibold">
                            PDF preview is not currently available for this copy.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (activeSubmission?.text || question.id) ? (
                  searchQuery.trim() && parsedQuestions.length > 0 ? (
                    <ol className="qb-qq" id="qq">
                      {filteredQuestions.length > 0 ? (
                        filteredQuestions.map((item, idx) => (
                          <li key={idx}>
                            <span className="n">{item.num}</span>
                            <p>
                              {item.text
                                .split(
                                  new RegExp(
                                    `(${searchQuery.replace(
                                      /[.*+?^${}()|[\]\\]/g,
                                      "\\$&"
                                    )})`,
                                    "gi"
                                  )
                                )
                                .map((part, pidx) =>
                                  part.toLowerCase() ===
                                  searchQuery.toLowerCase() ? (
                                    <mark
                                      key={pidx}
                                      className="bg-amber-300 dark:bg-amber-400 text-slate-950 font-bold px-1 rounded"
                                    >
                                      {part}
                                    </mark>
                                  ) : (
                                    part
                                  )
                                )}
                            </p>
                            <small>{item.marks} marks</small>
                          </li>
                        ))
                      ) : (
                        <li className="qb-nf" style={{ display: "block" }}>
                          No questions matching &ldquo;{searchQuery}&rdquo;.
                        </li>
                      )}
                    </ol>
                  ) : (
                    <DigitalExamPaper
                      key={`dep-${question.id}-${activeSubmission?.id || 0}`}
                      rawText={activeSubmission?.text || ""}
                      questionId={question.id}
                      defaultCourseName={question.course?.name}
                      defaultExamType={question.examType?.name}
                      defaultSemester={question.semester?.name}
                      defaultDept={question.department?.name}
                    />
                  )
                ) : (
                  <div className="p-8 text-center text-muted-foreground">
                    <p className="text-sm font-semibold">
                      No text transcript extracted for this question paper yet.
                    </p>
                    <p className="text-xs mt-1">Please use the PDF view to read the paper.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Sidebar */}
          <aside className="qb-sd">
            {/* Box 1: Available Exam Copies */}
            <section className="qb-bx">
              <h2 id="ch">Available exam copies ({submissions.length})</h2>
              <p>Different student copies and question snapshots</p>

              <ul className="qb-cl" id="cl">
                {(showAllCopies ? submissions : submissions.slice(0, 4)).map((sub, idx) => {
                  const isSelected = activeSubmission?.id === sub.id;
                  const title = sub.batch
                    ? `Batch ${sub.batch}`
                    : `Copy ${idx + 1}`;
                  const views = sub.viewCount || (idx === 0 ? 154 : 61 - idx * 10);

                  return (
                    <li
                      key={sub.id}
                      className="qb-cr"
                      aria-current={isSelected}
                    >
                      <button
                        type="button"
                        className="qb-pick"
                        onClick={() => handleSelectSubmission(sub, idx)}
                      >
                        <span className="qb-no">{idx + 1}</span>
                        <span>
                          <b>{title}</b>
                          <small>{sub.section ? `Section ${sub.section}` : "DIU Sync"}</small>
                        </span>
                        <span className="qb-vw2">{views} views</span>
                      </button>

                      <button
                        type="button"
                        className="qb-btn ic"
                        onClick={(e) => handleCopySpecificCopyLink(e, idx)}
                        aria-label={`Share copy ${idx + 1}`}
                      >
                        {copiedCopyIndex === idx ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </li>
                  );
                })}
                {submissions.length > 4 && (
                  <li className="sa">
                    <button
                      type="button"
                      className="qb-btn"
                      onClick={() => setShowAllCopies((v) => !v)}
                    >
                      {showAllCopies ? "Show fewer" : `Show all ${submissions.length} copies`}
                    </button>
                  </li>
                )}
              </ul>
            </section>

            {/* Box 2: Feedback Prompt */}
            <section className="qb-bx qb-fb3">
              <b>Was this question paper clear?</b>
              <div>
                <button
                  type="button"
                  className="qb-btn ic"
                  aria-pressed={feedback === "up"}
                  onClick={() => {
                    setFeedback("up");
                    showToast("Thanks for the feedback");
                  }}
                  aria-label="Yes, it was clear"
                >
                  <ThumbsUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  className="qb-btn ic"
                  aria-pressed={feedback === "down"}
                  onClick={() => {
                    setFeedback("down");
                    showToast("Thanks for the feedback");
                  }}
                  aria-label="No, it was not clear"
                >
                  <ThumbsDown className="w-4 h-4" />
                </button>
              </div>
            </section>

            {/* Box 3: Other Course Exams */}
            {relatedExams && relatedExams.length > 0 && (
              <section className="qb-bx">
                <h2>Other {question.course?.name} exams</h2>
                <p>Previous terms and question papers</p>

                <ul className="qb-ol" id="ol">
                  {(showAllOther ? relatedExams : relatedExams.slice(0, 6)).map((exam) => {
                    const letter = exam.examType?.name?.charAt(0) || "M";
                    const count = exam.submissionCounts?.published || 1;

                    return (
                      <li key={exam.id}>
                        <Link
                          className="qb-oe"
                          href={`/questionbank/${exam.id}`}
                        >
                          <span className="qb-lt">{letter}</span>
                          <b>
                            {exam.examType?.name}, {exam.semester?.name}
                          </b>
                          <small>
                            {count} {count === 1 ? "paper" : "papers"}
                          </small>
                        </Link>
                      </li>
                    );
                  })}
                  {relatedExams.length > 6 && (
                    <li className="sa">
                      <button
                        type="button"
                        className="qb-btn"
                        onClick={() => setShowAllOther((v) => !v)}
                      >
                        {showAllOther ? "Show fewer" : `Show all ${relatedExams.length} exams`}
                      </button>
                    </li>
                  )}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </main>

      {/* Floating Toast Notification */}
      <div
        className={`qb-toast ${toastMessage ? "on" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastMessage}
      </div>

      {/* Commute Audio Revision Player Modal / Dock */}
      <AudioRevisionPlayer
        payload={audioRevisionPayload}
        isOpen={isAudioRevisionOpen}
        onClose={() => setIsAudioRevisionOpen(false)}
      />

      {/* DIU Sync Footer */}
      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
