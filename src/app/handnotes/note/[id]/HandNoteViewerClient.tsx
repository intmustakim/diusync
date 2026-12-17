"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Share2,
  Check,
  Download,
  Lock,
  FileText,
  ZoomIn,
  ZoomOut,
  Moon,
  Maximize,
  Minimize,
  Calendar,
  Eye,
  KeyRound,
  ShieldAlert,
  ExternalLink,
  Loader2,
  Sparkles,
  ChevronRight,
  FileQuestion,
  HelpCircle,
  Headphones,
} from "lucide-react";
import { toast } from "sonner";
import { SafeHandNote } from "@/lib/notes";
import { SuggestedQuestionsResult } from "@/lib/questionbank";
import { SampleQuestionModal } from "@/components/notes/SampleQuestionModal";
import { AudioRevisionPlayer } from "@/components/audio/AudioRevisionPlayer";
import { generateHandNoteAudioRevision } from "@/lib/audio-revision";
import { SiteFooter } from "@/components/SiteFooter";
import "./note-view.css";

interface HandNoteViewerClientProps {
  note: SafeHandNote;
  noteId: string;
  relatedNotes?: SafeHandNote[];
  sampleQuestions?: SuggestedQuestionsResult;
}

const DC: Record<string, string> = {
  SWE: "#2563eb",
  CSE: "#7c3aed",
  EEE: "#d97706",
  CIS: "#0d9488",
  Pharmacy: "#db2777",
  PHR: "#db2777",
  BBA: "#16a34a",
  English: "#ea580c",
  ENG: "#ea580c",
  Civil: "#475569",
  CE: "#475569",
  Textile: "#4f46e5",
  TE: "#4f46e5",
  AS: "#16a34a",
  GEB: "#059669",
  LAW: "#b45309",
};

const KIND: Record<string, string> = {
  PDF: "#e5484d",
  DOCX: "#3b82f6",
  DOC: "#3b82f6",
  PPT: "#f08a24",
  PPTX: "#f08a24",
  IMG: "#10b981",
};

const ZOOM_LEVELS = [0.75, 1, 1.25, 1.5, 2];

export default function HandNoteViewerClient({
  note,
  noteId,
  relatedNotes = [],
  sampleQuestions,
}: HandNoteViewerClientProps) {
  // Password Unlock State
  const [isUnlocked, setIsUnlocked] = useState(!note.hasPassword);
  const [passwordInput, setPasswordInput] = useState("");
  const [viewToken, setViewToken] = useState<string>("");
  const [unlocking, setUnlocking] = useState(false);

  // Viewer Controls State
  const [zoomIndex, setZoomIndex] = useState(1); // 100%
  const [nightMode, setNightMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(true);
  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(null);
  const [sampleFilter, setSampleFilter] = useState<"all" | "quiz" | "mid" | "fin">("all");
  const [sqPulse, setSqPulse] = useState(false);
  const [isAudioOpen, setIsAudioOpen] = useState(false);

  const viewerRef = useRef<HTMLElement>(null);

  const audioRevisionPayload = useMemo(() => {
    return generateHandNoteAudioRevision({
      id: note.id,
      title: note.title,
      courseCode: note.courseCode,
      department: note.department,
      uploaderName: note.uploaderName,
      topic: note.topic,
      description: note.description,
    });
  }, [note]);

  // Sync fullscreen state
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  // Handle password unlock
  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim() || !note) return;

    try {
      setUnlocking(true);
      const res = await fetch(`/api/notes/${note.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput.trim() }),
      });

      const data = await res.json();
      const validToken = data.token || data.viewToken;
      if (data.success && validToken) {
        setViewToken(validToken);
        setIsUnlocked(true);
        toast.success("Document unlocked successfully!");
      } else {
        toast.error(data.error || "Incorrect password. Please try again.");
      }
    } catch {
      toast.error("Network error while verifying password.");
    } finally {
      setUnlocking(false);
    }
  };

  // Copy share link
  const handleShare = async () => {
    const title = `${note.title} – DIU Sync Notes\n${window.location.href.split("#")[0]}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(title);
      } else {
        const input = document.createElement("input");
        input.value = title;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopied(true);
      toast.success("Share link copied to clipboard!");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("Could not copy the link");
    }
  };

  // Format variables
  const deptColor = DC[note.department] || "#64748b";
  const fileTypeUpper = (note.fileType || "pdf").toUpperCase();
  const typeColor = KIND[fileTypeUpper] || "#8a8982";
  const authorInitial = (note.uploaderName || "D").charAt(0).toUpperCase();
  const dateStr = new Date(note.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const sizeStr = (note.fileSize / (1024 * 1024)).toFixed(1) + " MB";

  const streamUrl = `/api/notes/stream/${note.id}${
    viewToken ? `?token=${encodeURIComponent(viewToken)}` : ""
  }`;
  const downloadUrl = `${streamUrl}${streamUrl.includes("?") ? "&" : "?"}download=1`;

  return (
    <div className="nv-wrap">
      <main id="top">
        <div className="nv-w">
          {/* Back Navigation Button */}
          <Link href="/handnotes" className="nv-back">
            <ArrowLeft className="i" />
            Hand notes
          </Link>

          {/* Header Area */}
          <div
            className="nv-hd"
            id="nv-hd"
            style={{ "--dc": deptColor } as React.CSSProperties}
          >
            <div>
              {/* Badges / Tags */}
              <div className="nv-tags">
                <span className="nv-d" id="nv-dept">
                  {note.department}
                </span>
                <span className="nv-code" id="nv-code">
                  {note.courseCode}
                </span>
                <span
                  className="nv-ty"
                  id="nv-type"
                  style={{ "--k": typeColor } as React.CSSProperties}
                >
                  {fileTypeUpper}
                </span>
                {note.hasPassword && (
                  <span className="nv-pr">
                    <Lock className="w-3.5 h-3.5" />
                    Protected
                  </span>
                )}
              </div>

              {/* Title */}
              <h1 id="nv-title">{note.title}</h1>

              {/* Metadata */}
              <div className="nv-meta">
                <span>
                  <i className="av" id="nv-av">
                    {authorInitial}
                  </i>
                  <b id="nv-au">{note.uploaderName}</b>
                </span>
                <span>
                  <Calendar className="i" />
                  <span id="nv-dt">{dateStr}</span>
                </span>
                <span id="nv-sz">{sizeStr}</span>
                <span>
                  <Eye className="i" />
                  <span id="nv-vw">{note.views || 0} views</span>
                </span>
              </div>
            </div>

            {/* Actions: Share, Sample Questions, Open Tab & Download */}
            <div className="nv-act" id="nv-act">
              {sampleQuestions?.questions && sampleQuestions.questions.length > 0 && (
                <button
                  type="button"
                  className="btn s"
                  id="nv-sq"
                  title="View sample exam questions for this course"
                  onClick={() => {
                    const el = document.getElementById("nv-sqc");
                    if (el) {
                      el.scrollIntoView({ behavior: "smooth", block: "center" });
                      setSqPulse(false);
                      requestAnimationFrame(() => setSqPulse(true));
                    } else if (sampleQuestions.questions[0]) {
                      setSelectedQuestionId(sampleQuestions.questions[0].id);
                    }
                  }}
                >
                  <Sparkles className="i" />
                  <span>Sample questions ({sampleQuestions.questions.length})</span>
                </button>
              )}

              {/* 3-Min Commute Audio Revision Button */}
              <button
                type="button"
                className="btn au"
                id="au"
                aria-haspopup="dialog"
                title="Listen to 3-minute Commute Audio Revision"
                onClick={() => setIsAudioOpen(true)}
              >
                <Headphones className="i" />
                <span>Audio revision</span>
                <span className="mn" id="aum">3 min</span>
              </button>

              <button
                type="button"
                className="btn s"
                id="nv-sh"
                onClick={handleShare}
              >
                {copied ? <Check className="i text-emerald-500" /> : <Share2 className="i" />}
                {copied ? "Copied" : "Share"}
              </button>

              <a
                className="btn s"
                id="nv-ot"
                href={streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open document in a new tab"
              >
                <ExternalLink className="i" />
                Open
              </a>

              {note.allowDownload ? (
                <a
                  className="btn p"
                  id="nv-dl"
                  href={downloadUrl}
                  download={note.fileName}
                >
                  <Download className="i" />
                  Download
                </a>
              ) : (
                <span
                  className="nv-vo"
                  tabIndex={0}
                  title="You can read this note online, but it cannot be downloaded."
                >
                  <Lock className="i" />
                  View only
                </span>
              )}
            </div>
          </div>

          {/* 2-Column Main Layout: Viewer (Left) + Sidebar (Right) */}
          <div className="nv-lay">
            {/* Left Column: Note Viewer */}
            <section
              className="nv-v"
              id="nv-v"
              ref={viewerRef}
              aria-label="Note viewer"
            >
              {/* Viewer Toolbar */}
              <div className="nv-tb">
                <div className="nv-fn">
                  <FileText className="i" />
                  <span id="nv-fn" title={note.fileName}>
                    {note.fileName}
                  </span>
                </div>

                <span className="nv-pg" id="nv-pg">
                  1 / 1
                </span>

                {/* Zoom Controls */}
                <div className="nv-zg" id="nv-zg">
                  <button
                    type="button"
                    className="nv-ib"
                    id="nv-zo"
                    aria-label="Zoom out"
                    disabled={zoomIndex === 0}
                    onClick={() => setZoomIndex((prev) => Math.max(0, prev - 1))}
                  >
                    <ZoomOut className="i" />
                  </button>
                  <span id="nv-zl">{Math.round(ZOOM_LEVELS[zoomIndex] * 100)}%</span>
                  <button
                    type="button"
                    className="nv-ib"
                    id="nv-zi"
                    aria-label="Zoom in"
                    disabled={zoomIndex === ZOOM_LEVELS.length - 1}
                    onClick={() =>
                      setZoomIndex((prev) => Math.min(ZOOM_LEVELS.length - 1, prev + 1))
                    }
                  >
                    <ZoomIn className="i" />
                  </button>
                </div>

                {/* Night Reading Mode */}
                <button
                  type="button"
                  className="nv-ib"
                  id="nv-nm"
                  aria-pressed={nightMode}
                  aria-label="Night reading mode"
                  title="Night reading mode"
                  onClick={() => setNightMode((prev) => !prev)}
                >
                  <Moon className="i" />
                </button>

                {/* Fullscreen Toggle */}
                <button
                  type="button"
                  className="nv-ib"
                  id="nv-fs"
                  aria-label="Fullscreen"
                  title="Fullscreen"
                  onClick={() => {
                    const el = viewerRef.current;
                    if (!el) return;
                    if (document.fullscreenElement) {
                      document.exitFullscreen().catch(() => {});
                    } else if (el.requestFullscreen) {
                      el.requestFullscreen().catch(() => {
                        toast.error("Fullscreen is not supported here");
                      });
                    }
                  }}
                >
                  {isFullscreen ? <Minimize className="i" /> : <Maximize className="i" />}
                </button>
              </div>

              {/* Viewport Area */}
              <div
                className={`nv-st ${
                  !isUnlocked && note.hasPassword ? "locked" : ""
                }${nightMode ? " night" : ""}`}
                id="nv-st"
              >
                {!isUnlocked && note.hasPassword ? (
                  /* Password Protected Gate */
                  <div
                    style={{
                      display: "grid",
                      placeItems: "center",
                      minHeight: "560px",
                      padding: "40px 20px",
                    }}
                  >
                    <div
                      style={{
                        maxWidth: 420,
                        width: "100%",
                        padding: "36px 30px",
                        borderRadius: "24px",
                        border: "1px solid var(--bd)",
                        background: "var(--card)",
                        textAlign: "center",
                        boxShadow: "0 20px 40px -15px rgba(0,0,0,0.25)",
                      }}
                    >
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 16,
                          background: "color-mix(in srgb, #6366f1 14%, transparent)",
                          color: "#6366f1",
                          display: "grid",
                          placeItems: "center",
                          margin: "0 auto 16px",
                        }}
                      >
                        <Lock className="w-7 h-7" />
                      </div>
                      <h3
                        style={{
                          fontSize: 20,
                          fontWeight: 800,
                          fontFamily: "Bricolage Grotesque, Geist, sans-serif",
                          color: "var(--fg)",
                        }}
                      >
                        Password Protected Note
                      </h3>
                      <p
                        style={{
                          fontSize: 13.5,
                          color: "var(--mut)",
                          marginTop: 8,
                          lineHeight: 1.5,
                        }}
                      >
                        This study material has been locked by the author or administrator.
                        Please enter the access passcode to read and study.
                      </p>
                      <form
                        onSubmit={handleUnlock}
                        style={{ marginTop: 22, textAlign: "left" }}
                      >
                        <label
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: "var(--fg)",
                            display: "block",
                            marginBottom: 6,
                          }}
                        >
                          Passcode
                        </label>
                        <div style={{ position: "relative" }}>
                          <KeyRound
                            className="w-4 h-4"
                            style={{
                              position: "absolute",
                              left: 14,
                              top: "50%",
                              transform: "translateY(-50%)",
                              color: "var(--mut)",
                            }}
                          />
                          <input
                            type="password"
                            required
                            autoFocus
                            placeholder="Enter note password..."
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            style={{
                              width: "100%",
                              height: 46,
                              paddingLeft: 40,
                              paddingRight: 14,
                              borderRadius: 12,
                              border: "1px solid var(--fbd)",
                              background: "var(--fld)",
                              color: "var(--fg)",
                              fontSize: 14,
                              outline: "none",
                            }}
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={unlocking || !passwordInput.trim()}
                          className="btn p"
                          style={{
                            width: "100%",
                            height: 46,
                            borderRadius: 12,
                            marginTop: 14,
                            fontWeight: 700,
                            fontSize: 14,
                          }}
                        >
                          {unlocking ? "Verifying..." : "Unlock note"}
                        </button>
                      </form>
                    </div>
                  </div>
                ) : note.fileType === "docx" || note.fileType === "doc" ? (
                  /* Word Document Fallback View */
                  <div className="nv-word-card">
                    <div className="nv-word-icon">
                      <FileText className="w-10 h-10 text-blue-500" />
                    </div>
                    <h3>Microsoft Word Document</h3>
                    <p>
                      This study material is in <b>{fileTypeUpper}</b> format. Web browsers do not render Word files directly in the online viewer, but you can download or open it using Word or Google Docs.
                    </p>
                    {note.allowDownload ? (
                      <a
                        href={downloadUrl}
                        download={note.fileName}
                        className="btn p"
                        style={{ marginTop: 20, height: 48, borderRadius: 14 }}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download {note.fileName} ({sizeStr})
                      </a>
                    ) : (
                      <p style={{ marginTop: 16, color: "#d97706", fontWeight: 600, fontSize: 14 }}>
                        Direct file download is restricted by the administrator.
                      </p>
                    )}
                  </div>
                ) : (
                  /* Embed Viewer Document Sheet */
                  <div
                    className="nv-p"
                    style={{
                      width:
                        zoomIndex === 1
                          ? "100%"
                          : `${ZOOM_LEVELS[zoomIndex] * 100}%`,
                      height: "100%",
                      position: "relative",
                    }}
                  >
                    {isPdfLoading && (
                      <div className="nv-loading-box">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                        <span style={{ fontSize: 13.5, color: "var(--mut)", fontWeight: 500 }}>
                          Loading document from secure storage...
                        </span>
                      </div>
                    )}
                    <iframe
                      className="nv-fr"
                      title={note.title}
                      src={`${streamUrl}#toolbar=0&navpanes=0&view=FitH`}
                      onLoad={() => setIsPdfLoading(false)}
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Right Column: Sidebar */}
            <aside className="nv-sd">
              {/* Card 1: About this note */}
              <section className="nv-c">
                <h2>About this note</h2>
                <dl className="nv-dl" id="nv-det">
                  <div>
                    <dt>Course</dt>
                    <dd>{note.courseCode}</dd>
                  </div>
                  <div>
                    <dt>Department</dt>
                    <dd>{note.department}</dd>
                  </div>
                  <div>
                    <dt>Uploaded by</dt>
                    <dd>{note.uploaderName}</dd>
                  </div>
                  <div>
                    <dt>Date</dt>
                    <dd>{dateStr}</dd>
                  </div>
                  <div>
                    <dt>File</dt>
                    <dd>
                      {fileTypeUpper} · {sizeStr}
                    </dd>
                  </div>
                  <div>
                    <dt>Views</dt>
                    <dd>{note.views || 0}</dd>
                  </div>
                </dl>
              </section>

              {/* Card 2: Sample Questions (Smart Suggestion from Question Bank) */}
              {sampleQuestions?.questions && sampleQuestions.questions.length > 0 && (() => {
                const allQuestions = sampleQuestions.questions;
                const quizQuestions = allQuestions.filter((q) => q.examType.name.toLowerCase().includes("quiz"));
                const midQuestions = allQuestions.filter((q) => q.examType.name.toLowerCase().includes("mid"));
                const finQuestions = allQuestions.filter((q) => q.examType.name.toLowerCase().includes("fin"));
                const filtered =
                  sampleFilter === "quiz"
                    ? quizQuestions
                    : sampleFilter === "mid"
                    ? midQuestions
                    : sampleFilter === "fin"
                    ? finQuestions
                    : allQuestions;

                return (
                  <section
                    className={`nv-c${sqPulse ? " sq-pulse" : ""}`}
                    id="nv-sqc"
                    onAnimationEnd={() => setSqPulse(false)}
                  >
                    <div className="sq-h">
                      <div>
                        <h2>
                          <Sparkles className="i" />
                          Sample questions
                        </h2>
                        <p id="sq-c">
                          {sampleQuestions.matchedCourse?.name || note.courseCode}
                        </p>
                      </div>
                      <span className="sq-n" id="sq-n">
                        {allQuestions.length} {allQuestions.length === 1 ? "paper" : "papers"}
                      </span>
                    </div>

                    <div className="sq-t" id="sq-t" role="group" aria-label="Filter papers">
                      <button
                        type="button"
                        aria-pressed={sampleFilter === "all"}
                        onClick={() => setSampleFilter("all")}
                      >
                        All ({allQuestions.length})
                      </button>
                      {quizQuestions.length > 0 && (
                        <button
                          type="button"
                          aria-pressed={sampleFilter === "quiz"}
                          onClick={() => setSampleFilter("quiz")}
                        >
                          Quiz ({quizQuestions.length})
                        </button>
                      )}
                      {midQuestions.length > 0 && (
                        <button
                          type="button"
                          aria-pressed={sampleFilter === "mid"}
                          onClick={() => setSampleFilter("mid")}
                        >
                          Midterm ({midQuestions.length})
                        </button>
                      )}
                      {finQuestions.length > 0 && (
                        <button
                          type="button"
                          aria-pressed={sampleFilter === "fin"}
                          onClick={() => setSampleFilter("fin")}
                        >
                          Final ({finQuestions.length})
                        </button>
                      )}
                    </div>

                    <ul className="sq-l" id="sq-l">
                      {filtered.length > 0 ? (
                        filtered.map((q) => {
                          const examName = q.examType.name;
                          const isQuiz = examName.toLowerCase().includes("quiz");
                          const isMid = examName.toLowerCase().includes("mid");
                          const isFin = examName.toLowerCase().includes("fin");
                          const shortExam = isQuiz ? "Quiz" : isMid ? "Midterm" : isFin ? "Final" : examName;
                          const badgeColors = isQuiz
                            ? { k: "#f59e0b", ink: "#1a1204" }
                            : isMid
                            ? { k: "#8b5cf6", ink: "#fff" }
                            : isFin
                            ? { k: "#3b82f6", ink: "#fff" }
                            : { k: "#64748b", ink: "#fff" };

                          return (
                            <li key={q.id}>
                              <button
                                type="button"
                                onClick={() => setSelectedQuestionId(q.id)}
                              >
                                <span
                                  className="sq-b"
                                  style={
                                    {
                                      "--k": badgeColors.k,
                                      "--ink": badgeColors.ink,
                                    } as React.CSSProperties
                                  }
                                >
                                  {shortExam}
                                </span>
                                <b>{q.semester.name}</b>
                                <small>
                                  {q.viewCount
                                    ? `${q.viewCount.toLocaleString()} views`
                                    : `${q.submissionCounts.published || 1} copy`}
                                </small>
                                <ChevronRight className="i" />
                              </button>
                            </li>
                          );
                        })
                      ) : (
                        <li className="sq-em">No papers in this group.</li>
                      )}
                    </ul>
                  </section>
                );
              })()}

              {/* Card 3: More notes */}
              {relatedNotes && relatedNotes.length > 0 && (
                <section className="nv-c">
                  <h2>More notes</h2>
                  <ul className="nv-rl" id="nv-rl">
                    {relatedNotes.map((r) => {
                      const rDeptColor = DC[r.department] || "#64748b";
                      return (
                        <li key={r.id}>
                          <Link
                            href={`/handnotes/note/${r.id}`}
                            style={{ "--dc": rDeptColor } as React.CSSProperties}
                          >
                            <i></i>
                            <div>
                              <b>{r.title}</b>
                              <small>
                                {r.courseCode} · {r.views || 0} views
                              </small>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </aside>
          </div>
        </div>
      </main>

      {/* Interactive Sample Question Viewer Modal */}
      <SampleQuestionModal
        questionId={selectedQuestionId}
        onClose={() => setSelectedQuestionId(null)}
      />

      {/* Commute Audio Revision Player Modal / Dock */}
      <AudioRevisionPlayer
        payload={audioRevisionPayload}
        isOpen={isAudioOpen}
        onClose={() => setIsAudioOpen(false)}
      />

      <SiteFooter />
    </div>
  );
}
