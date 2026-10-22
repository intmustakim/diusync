"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { 
  ArrowLeft, Download, Share2, Bookmark, Check, ThumbsUp, ThumbsDown, 
  FileText, ExternalLink, Eye, Calendar, User, Sparkles, Layers, RefreshCw,
  Sun, Moon, Search
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { QuestionDetail, QuestionSummary, Submission } from "@/lib/questionbank";
import { saveRecentQuestion } from "./RecentlyViewedSection";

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
  return `cp${idx + 1}`.padEnd(6, '0');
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

  const [activeSubmission, setActiveSubmission] = useState<Submission | null>(resolveInitialSub());
  const [activeTab, setActiveTab] = useState<"pdf" | "text">("pdf");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCopyIndex, setCopiedCopyIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [isPdfDarkMode, setIsPdfDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const activeIndex = useMemo(() => {
    if (!activeSubmission) return 0;
    const idx = submissions.findIndex((s) => s.id === activeSubmission.id);
    return idx >= 0 ? idx : 0;
  }, [submissions, activeSubmission]);

  // Record to Recent History
  useEffect(() => {
    if (question?.id && question?.course?.name) {
      saveRecentQuestion({
        id: question.id,
        courseName: question.course.name,
        departmentShortName: question.department?.shortName,
        examTypeName: question.examType?.name,
        semesterName: question.semester?.name,
      });
    }
  }, [question]);

  // Sync if initialCopyCode, initialCopy or initialSubmissionId prop changes
  useEffect(() => {
    const sub = resolveInitialSub();
    if (sub) {
      setActiveSubmission(sub);
    }
  }, [initialCopyCode, initialCopy, initialSubmissionId, question.id]);

  // Keep URL in sync on initial mount with the professional 6-letter copy code path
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

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === "undefined") return;
      const pathname = window.location.pathname;
      const parts = pathname.split("/").filter(Boolean);
      if (parts.length >= 3 && parts[0] === "questionbank") {
        const urlCode = parts[2].toLowerCase();
        const match = submissions.find((s, idx) => getCopyCode(s, idx).toLowerCase() === urlCode);
        if (match) {
          setActiveSubmission(match);
          return;
        }
      }
      const params = new URLSearchParams(window.location.search);
      const copyParam = params.get("copy");
      if (copyParam) {
        const c = parseInt(copyParam, 10);
        if (c >= 1 && c <= submissions.length) {
          setActiveSubmission(submissions[c - 1]);
        }
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [submissions]);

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
      navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCopySpecificCopyLink = (e: React.MouseEvent, copyIdx: number) => {
    e.stopPropagation();
    if (typeof window !== "undefined") {
      const targetSub = submissions[copyIdx];
      const shareUrl = getShareUrl(targetSub, copyIdx);
      navigator.clipboard.writeText(shareUrl);
      setCopiedCopyIndex(copyIdx);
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

  const pdfFileUrl = pdfFileId ? `/api/questionbank/file/${pdfFileId}.pdf` : "";


  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8 font-sans">
      {/* 1. Breadcrumbs */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground font-medium">
          {onBack ? (
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-foreground hover:text-primary transition-colors font-bold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>DIUSync Q. Bank</span>
            </button>
          ) : (
            <Link
              href="/questionbank"
              className="inline-flex items-center gap-1.5 text-foreground hover:text-primary transition-colors font-bold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>DIUSync Q. Bank</span>
            </Link>
          )}
          <span>/</span>
          <span className="font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
            {question.department?.shortName}
          </span>
          <span>/</span>
          <span className="truncate max-w-[200px] sm:max-w-none text-foreground font-bold">
            {question.course?.name}
          </span>
        </div>
      </div>

      {/* 2. Paper Header & Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border/70">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 text-white flex items-center justify-center font-black text-xl shrink-0 shadow-md">
              {question.course?.name?.charAt(0) || "Q"}
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                {question.course?.name}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/15 text-primary">
                  {question.examType?.name}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-muted-foreground">
                  {question.semester?.name}
                </span>
                <span className="text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">
                  {question.department?.name}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Top Action Buttons */}
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            onClick={handleShare}
            className="p-2.5 rounded-xl border border-border/80 hover:bg-muted text-foreground transition-colors flex items-center gap-1.5 text-xs font-semibold shadow-xs"
            title="Share"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                <span className="text-emerald-500 font-bold">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>

          {pdfFileUrl && (
            <a
              href={pdfFileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-xl border border-border/80 hover:bg-muted text-foreground transition-colors flex items-center gap-1.5 text-xs font-semibold shadow-xs"
              title="Open full PDF in new tab"
            >
              <ExternalLink className="w-4 h-4" />
              <span className="hidden sm:inline">Open in Tab</span>
            </a>
          )}

          {pdfFileUrl && (
            <a
              href={pdfFileUrl}
              download={`${question.course?.name || "exam"}-${question.examType?.name || "question"}.pdf`}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold shadow-xs transition-transform active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </a>
          )}
        </div>
      </div>

      {/* 3. Main Viewer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Left Column (8 cols): PDF / OCR Text Viewer */}
        <div className="lg:col-span-8 flex flex-col gap-3.5">
          {/* Paper Info & View Mode Toggle & Search */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-card border border-border/80 shadow-xs">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-foreground">
              <span className="px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary font-bold">
                {activeSubmission?.batch ? `Batch ${activeSubmission.batch}` : "Paper Copy"}
              </span>
              {activeSubmission?.section && (
                <span className="px-2 py-0.5 rounded-lg bg-muted text-muted-foreground font-semibold">
                  Section {activeSubmission.section}
                </span>
              )}
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground truncate max-w-[160px] sm:max-w-[200px]">
                Shared by DIU Sync
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* In-paper Keyword Search Input */}
              {activeSubmission?.text && (
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search in questions..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (e.target.value.trim() && activeTab !== "text") {
                        setActiveTab("text");
                      }
                    }}
                    className="pl-8 pr-6 py-1 text-xs rounded-xl border border-border/80 bg-background text-foreground placeholder:text-muted-foreground w-36 sm:w-52 focus:w-60 focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 text-muted-foreground hover:text-foreground text-xs font-bold"
                    >
                      ×
                    </button>
                  )}
                </div>
              )}

              {/* Mode Selector */}
              <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl">
                <button
                  onClick={() => setActiveTab("pdf")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    activeTab === "pdf"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  PDF View
                </button>
                {activeSubmission?.text && (
                  <button
                    onClick={() => setActiveTab("text")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      activeTab === "text"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Questions / Text
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Viewer Card */}
          <div className="relative w-full rounded-3xl border border-border/80 bg-card overflow-hidden shadow-sm min-h-[550px] sm:min-h-[680px] flex flex-col">
            {activeTab === "pdf" && activeSubmission?.fileUrl ? (
              <div className="relative w-full flex-1 flex flex-col bg-[#404448] dark:bg-[#18191E]">
                {/* Embedded PDF Toolbar */}
                <div className="w-full px-4 py-2.5 bg-[#2B2E31] dark:bg-[#121316] text-white flex items-center justify-between text-xs select-none border-b border-white/10">
                  <span className="font-semibold truncate max-w-[280px]">
                    {question.course?.name} · {question.examType?.name}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    {/* PDF Night Mode Toggle */}
                    <button
                      onClick={() => setIsPdfDarkMode(!isPdfDarkMode)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        isPdfDarkMode
                          ? "bg-amber-400 text-slate-950 shadow-xs"
                          : "bg-white/15 hover:bg-white/25 text-white"
                      }`}
                      title="Night Mode (Inverts bright white PDF background for comfortable night studying)"
                    >
                      {isPdfDarkMode ? (
                        <Sun className="w-3.5 h-3.5 text-amber-950" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 text-amber-300" />
                      )}
                      <span>{isPdfDarkMode ? "Light Mode" : "Night Mode"}</span>
                    </button>

                    <a
                      href={pdfFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Fullscreen View</span>
                    </a>
                  </div>
                </div>

                {/* PDF Object Embed with Fallback and Night Mode filter */}
                <div
                  className="relative w-full flex-1 min-h-[420px] sm:min-h-[650px] transition-all duration-300 flex flex-col"
                  style={
                    isPdfDarkMode
                      ? { filter: "invert(0.9) hue-rotate(180deg) contrast(1.15) brightness(0.95)" }
                      : undefined
                  }
                >
                  {/* Mobile-Optimized PDF Card: Mobile browsers (e.g. Android Chrome) cannot render inline object/iframe PDFs */}
                  <div className="sm:hidden p-6 flex flex-col items-center justify-center text-center gap-4 bg-card/90 dark:bg-card/40 rounded-2xl border border-border/80 my-auto py-10 mx-3 shadow-xs">
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-xs">
                      <FileText className="w-8 h-8" />
                    </div>
                    
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-foreground">
                        {question.course?.name || "Exam Question Paper"}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {question.examType?.name} · {question.semester?.name}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2.5 w-full max-w-xs pt-2">
                      <a
                        href={pdfFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold shadow-xs transition-transform active:scale-95"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Open & Read Full PDF</span>
                      </a>

                      <a
                        href={pdfFileUrl}
                        download={`${question.course?.name || "exam"}-${question.examType?.name || "question"}.pdf`}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-border/80 bg-background/50 hover:bg-muted text-foreground text-xs font-semibold transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download PDF File</span>
                      </a>

                      {activeSubmission?.text && (
                        <button
                          onClick={() => setActiveTab("text")}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-primary hover:bg-primary/10 text-xs font-semibold transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Extracted Questions (Text)</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Desktop / Tablet Inline PDF Viewer */}
                  <object
                    data={pdfFileUrl}
                    type="application/pdf"
                    className="hidden sm:block w-full h-full min-h-[520px] sm:min-h-[650px] border-0"
                  >
                    <iframe
                      src={pdfFileUrl}
                      className="w-full h-full min-h-[520px] sm:min-h-[650px] border-0"
                      title="DIUSync Question Paper"
                    >
                      <div className="p-8 text-center text-white flex flex-col items-center justify-center gap-3">
                        <p className="text-base font-bold">PDF Preview</p>
                        <a
                          href={pdfFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-xl bg-primary text-white font-semibold text-sm"
                        >
                          Open PDF in New Window
                        </a>
                      </div>
                    </iframe>
                  </object>
                </div>
              </div>
            ) : (
              /* Text OCR Reading Tab with Highlighted Search */
              <div className="p-6 sm:p-8 overflow-y-auto max-h-[680px]">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/60 mb-6">
                  <div>
                    <h3 className="text-base font-bold text-foreground">Extracted Exam Questions</h3>
                    <p className="text-xs text-muted-foreground">
                      Parsed question text for rapid study and keyword searching
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {searchQuery.trim() && (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        Searching: &quot;{searchQuery}&quot;
                      </span>
                    )}
                    <button
                      onClick={() => {
                        if (activeSubmission?.text) {
                          navigator.clipboard.writeText(activeSubmission.text);
                          alert("Question text copied to clipboard!");
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-xl border border-border/80 text-xs font-bold hover:bg-muted transition-colors"
                    >
                      Copy Text
                    </button>
                  </div>
                </div>

                <div className="whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed text-foreground/90 selection:bg-primary/20">
                  {activeSubmission?.text ? (
                    searchQuery.trim() ? (
                      activeSubmission.text
                        .split(new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"))
                        .map((part, i) =>
                          part.toLowerCase() === searchQuery.toLowerCase() ? (
                            <mark
                              key={i}
                              className="bg-amber-300 dark:bg-amber-400 text-slate-950 font-black px-1 py-0.5 rounded shadow-xs"
                            >
                              {part}
                            </mark>
                          ) : (
                            part
                          )
                        )
                    ) : (
                      activeSubmission.text
                    )
                  ) : (
                    "No text available for this paper."
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar (4 cols): Exam Submissions Copies & Course History */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Card 1: Submissions Copies */}
          <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs">
            <div className="mb-3.5">
              <h3 className="text-sm font-black text-foreground">
                Available Exam Copies ({submissions.length})
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Different student copies and question snapshots
              </p>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {submissions.map((sub, idx) => {
                const isSelected = activeSubmission?.id === sub.id;
                const label = sub.section
                  ? `Section ${sub.section}${sub.batch ? ` · Batch ${sub.batch}` : ""}`
                  : sub.batch
                  ? `Batch ${sub.batch}`
                  : `Paper Copy ${idx + 1}`;

                return (
                  <div
                    key={sub.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectSubmission(sub, idx)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectSubmission(sub, idx);
                      }
                    }}
                    className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? "bg-primary/10 border-primary text-primary shadow-xs ring-1 ring-primary/30"
                        : "bg-muted/30 border-border/60 hover:bg-muted/70 text-foreground"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {idx + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{label}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        Shared by DIU Sync
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {sub.viewCount || 0} views
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCopySpecificCopyLink(e, idx)}
                        className={`p-1.5 rounded-lg border transition-all ${
                          copiedCopyIndex === idx
                            ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-500"
                            : isSelected
                            ? "bg-primary/20 border-primary/30 text-primary hover:bg-primary/30"
                            : "border-border/60 hover:bg-background hover:text-foreground text-muted-foreground"
                        }`}
                        title={`Copy direct link for Paper Copy ${idx + 1}`}
                      >
                        {copiedCopyIndex === idx ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 2: Helpful Feedback */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 sm:p-5 shadow-xs flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-foreground">
              Was this question paper clear?
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFeedback("up")}
                className={`p-2 rounded-xl border transition-colors ${
                  feedback === "up"
                    ? "bg-emerald-500 text-white border-emerald-500"
                    : "border-border/70 hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
                title="Yes, clear"
              >
                <ThumbsUp className="w-4 h-4" />
              </button>
              <button
                onClick={() => setFeedback("down")}
                className={`p-2 rounded-xl border transition-colors ${
                  feedback === "down"
                    ? "bg-rose-500 text-white border-rose-500"
                    : "border-border/70 hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
                title="Not clear"
              >
                <ThumbsDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Card 3: Other Exams for this Course */}
          {relatedExams && relatedExams.length > 0 && (
            <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs">
              <div className="mb-3.5">
                <h3 className="text-sm font-black text-foreground">
                  Other {question.course?.name} Exams
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Previous terms and question papers
                </p>
              </div>

              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {relatedExams.map((exam) => (
                  <Link
                    key={exam.id}
                    href={`/questionbank/${exam.id}`}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted/60 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-black text-xs shrink-0">
                        {exam.examType?.name?.charAt(0) || "E"}
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                          {exam.examType?.name}, {exam.semester?.name}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-muted-foreground px-2 py-0.5 rounded-md bg-muted shrink-0">
                      {exam.submissionCounts?.published || 1}{" "}
                      {exam.submissionCounts?.published === 1 ? "paper" : "papers"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
