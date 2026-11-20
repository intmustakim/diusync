"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  ExternalLink,
  Download,
  FileText,
  FileQuestion,
  Loader2,
  Calendar,
  Layers,
  Sparkles,
} from "lucide-react";
import { QuestionDetail, Submission } from "@/lib/questionbank";

interface SampleQuestionModalProps {
  questionId: number | null;
  onClose: () => void;
}

export function SampleQuestionModal({
  questionId,
  onClose,
}: SampleQuestionModalProps) {
  const [data, setData] = useState<QuestionDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSubIndex, setActiveSubIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"pdf" | "text">("pdf");
  const [isPdfLoading, setIsPdfLoading] = useState(true);

  // Fetch question details whenever questionId changes
  useEffect(() => {
    if (!questionId) {
      setData(null);
      setError(null);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);
    setIsPdfLoading(true);
    setActiveSubIndex(0);
    setActiveTab("pdf");

    fetch(`/api/questionbank/questions/${questionId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Could not load question paper");
        return res.json();
      })
      .then((json) => {
        if (isMounted) {
          const questionData = json.question || json;
          setData(questionData);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || "Failed to load question");
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [questionId]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (questionId) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [questionId, onClose]);

  if (!questionId) return null;

  const submissions = data?.submissions || [];
  const currentSub: Submission | null = submissions[activeSubIndex] || submissions[0] || null;

  const pdfFileId = currentSub?.fileId || "";
  const pdfUrl = pdfFileId
    ? `/api/questionbank/file/${pdfFileId}.pdf`
    : currentSub?.fileUrl || "";

  const examTypeName = data?.examType?.name || "Exam";
  const semesterName = data?.semester?.name || "";
  const courseName = data?.course?.name || "Sample Question";
  const deptName = data?.department?.shortName || "";

  // Badge color helper
  const getExamBadgeClass = (type: string) => {
    const lower = type.toLowerCase();
    if (lower.includes("mid")) return "nv-modal-badge mid";
    if (lower.includes("fin")) return "nv-modal-badge fin";
    return "nv-modal-badge quiz";
  };

  return (
    <div
      className="nv-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-modal-title"
    >
      <div
        className="nv-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="nv-modal-header">
          <div className="nv-modal-title-box">
            <div className="nv-modal-meta-row">
              <span className={getExamBadgeClass(examTypeName)}>
                {examTypeName}
              </span>
              {semesterName && (
                <span className="nv-modal-sem">
                  <Calendar className="w-3.5 h-3.5 inline mr-1 opacity-70" />
                  {semesterName}
                </span>
              )}
              {deptName && (
                <span className="nv-modal-dept">{deptName}</span>
              )}
              {currentSub?.batch && (
                <span className="nv-modal-batch">
                  Batch {currentSub.batch}
                  {currentSub.section ? ` (${currentSub.section})` : ""}
                </span>
              )}
            </div>
            <h2 id="sample-modal-title" className="nv-modal-title">
              {courseName}
            </h2>
          </div>

          {/* Header Action Buttons */}
          <div className="nv-modal-actions">
            {pdfUrl && (
              <a
                href={pdfUrl}
                download={`${courseName.replace(/\s+/g, "_")}_${examTypeName}.pdf`}
                className="nv-modal-btn"
                title="Download Question Paper"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Download</span>
              </a>
            )}

            <a
              href={`/questionbank/${questionId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="nv-modal-btn"
              title="Open full paper in new tab"
            >
              <ExternalLink className="w-4 h-4" />
              <span className="hidden sm:inline">Full view</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="nv-modal-close"
              aria-label="Close question preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Sub-bar: Copies switcher & Mode tab */}
        {submissions.length > 0 && (
          <div className="nv-modal-subbar">
            {/* Copies Tab */}
            <div className="nv-modal-copies">
              <span className="nv-copies-label">
                <Layers className="w-3.5 h-3.5" /> Copies:
              </span>
              {submissions.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`nv-copy-btn ${activeSubIndex === idx ? "active" : ""}`}
                  onClick={() => {
                    setActiveSubIndex(idx);
                    setIsPdfLoading(true);
                  }}
                >
                  Copy {idx + 1}
                </button>
              ))}
            </div>

            {/* Mode: PDF vs Questions */}
            {currentSub?.text && (
              <div className="nv-modal-seg">
                <button
                  type="button"
                  className={activeTab === "pdf" ? "active" : ""}
                  onClick={() => setActiveTab("pdf")}
                >
                  PDF
                </button>
                <button
                  type="button"
                  className={activeTab === "text" ? "active" : ""}
                  onClick={() => setActiveTab("text")}
                >
                  Questions
                </button>
              </div>
            )}
          </div>
        )}

        {/* Modal Body / Viewer */}
        <div className="nv-modal-body">
          {loading ? (
            <div className="nv-modal-loading">
              <Loader2 className="w-9 h-9 animate-spin text-blue-500" />
              <p>Loading question paper...</p>
            </div>
          ) : error ? (
            <div className="nv-modal-error">
              <FileQuestion className="w-12 h-12 text-rose-500 mb-2" />
              <h4>Could not load question paper</h4>
              <p>{error}</p>
              <button
                type="button"
                className="btn s mt-4"
                onClick={() => onClose()}
              >
                Close
              </button>
            </div>
          ) : activeTab === "text" && currentSub?.text ? (
            <div className="nv-modal-text-view">
              <pre>{currentSub.text}</pre>
            </div>
          ) : pdfUrl ? (
            <div className="nv-modal-frame-wrap">
              {isPdfLoading && (
                <div className="nv-modal-pdf-loading">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  <span>Loading PDF document...</span>
                </div>
              )}
              <iframe
                src={`${pdfUrl}#toolbar=0&navpanes=0`}
                title={`${courseName} Question Paper`}
                className="nv-modal-iframe"
                onLoad={() => setIsPdfLoading(false)}
              />
            </div>
          ) : (
            <div className="nv-modal-empty">
              <FileText className="w-12 h-12 text-muted-foreground mb-2" />
              <p>PDF preview is not available for this copy.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
