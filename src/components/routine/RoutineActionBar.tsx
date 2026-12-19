import React, { useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import type { ClassEntry } from "@/lib/types";
import { renderRoutinePoster } from "@/lib/poster";
import { renderExamRoutinePoster } from "@/lib/exam-routine-poster";
import { generateICS } from "@/lib/ics";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import "./routine-view.css";

interface RoutineActionBarProps {
  classes: ClassEntry[];
  batch: string;
  section: string;
  semester: string;
  university: string;
  department: string;
  motto: string;
  notice: string;
  effectiveFrom?: string;
  teacher?: string;
  matcherUrl: string;
  isSaved: boolean;
  onToggleSave: () => void;
  isExam?: boolean;
  examTerm?: string;
  allDates?: string[];
}

export function RoutineActionBar({
  classes,
  batch,
  section,
  semester,
  university,
  department,
  motto,
  notice,
  effectiveFrom,
  teacher,
  matcherUrl,
  isSaved,
  onToggleSave,
  isExam = false,
  examTerm,
  allDates,
}: RoutineActionBarProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const { theme, resolvedTheme } = useTheme();
  const activeTheme = resolvedTheme || theme;

  const isFaculty = Boolean(
    teacher ||
      batch?.toLowerCase() === "teacher" ||
      batch?.toLowerCase() === "faculty"
  );
  const facultyTeacherCode = teacher || (isFaculty ? section : undefined);
  const isExamMode = isExam || classes.some((c) => !!c.date);

  const getPoster = async () =>
    isExamMode
      ? renderExamRoutinePoster({
          classes,
          batch,
          section,
          semester,
          university,
          department,
          motto,
          notice,
          effectiveFrom,
          examTerm,
          logoUrl: "/icon-512x512.png",
          allDates,
          theme: activeTheme,
        })
      : renderRoutinePoster({
          classes,
          batch,
          section,
          semester,
          university,
          department,
          motto,
          notice,
          ...(effectiveFrom ? { effectiveFrom } : {}),
          ...(facultyTeacherCode ? { teacher: facultyTeacherCode } : {}),
          logoUrl: "/icon-512x512.png",
        });

  const downloadImage = async () => {
    if (busy) return;
    setBusy("image");
    try {
      const canvas = await getPoster();
      const blob = await exportPngWithinLimit(canvas, 1024 * 1024);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `routine-${batch}-${section}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast.success("Routine image downloaded");
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, "image-render"));
    } finally {
      setBusy(null);
    }
  };

  const downloadPdf = async () => {
    if (busy) return;
    setBusy("pdf");
    try {
      const [{ jsPDF }, canvas] = await Promise.all([
        import("jspdf"),
        getPoster(),
      ]);
      const isLandscape = canvas.width > canvas.height;
      const pdf = new jsPDF({
        orientation: isLandscape ? "landscape" : "portrait",
        unit: "pt",
        format: "a4",
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 20;
      const targetW = pageW - margin * 2;
      const targetH = pageH - margin * 2;
      const scale = Math.min(targetW / canvas.width, targetH / canvas.height);
      const imgW = canvas.width * scale;
      const imgH = canvas.height * scale;
      const x = (pageW - imgW) / 2;
      const y = (pageH - imgH) / 2;

      pdf.addImage(canvas.toDataURL("image/png"), "PNG", x, y, imgW, imgH);
      pdf.save(`routine-${batch}-${section}.pdf`);
      toast.success("Routine PDF downloaded");
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, "pdf-export"));
    } finally {
      setBusy(null);
    }
  };

  const downloadIcs = () => {
    if (busy) return;
    setBusy("ics");
    try {
      const ics = generateICS(classes, batch, section);
      const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `routine-${batch}-${section}.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast.success("Calendar events file downloaded");
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, "ics-export"));
    } finally {
      setBusy(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const title = `Class Routine – Batch ${batch} Section ${section}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* User cancelled or not supported, fall through to clipboard */
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    }
  };

  return (
    <div className="rt-ab">
      {/* 1. Save Image */}
      <button
        type="button"
        className="rt-b"
        id="aim"
        onClick={downloadImage}
        disabled={busy !== null}
        aria-label="Save image"
      >
        <svg className="i" viewBox="0 0 24 24">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
        </svg>
        <span>{busy === "image" ? "Rendering…" : "Save image"}</span>
      </button>

      {/* 2. Save PDF */}
      <button
        type="button"
        className="rt-b"
        id="apd"
        onClick={downloadPdf}
        disabled={busy !== null}
        aria-label="Save PDF"
      >
        <svg className="i" viewBox="0 0 24 24">
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
        <span>{busy === "pdf" ? "Rendering…" : "Save PDF"}</span>
      </button>

      {/* 3. Add to Calendar */}
      <button
        type="button"
        className="rt-b"
        id="acl"
        onClick={downloadIcs}
        disabled={busy !== null}
        aria-label="Add to calendar"
      >
        <svg className="i" viewBox="0 0 24 24">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4" />
        </svg>
        <span>{busy === "ics" ? "Processing…" : "Add to calendar"}</span>
      </button>

      {/* 4. Print */}
      <button
        type="button"
        className="rt-b"
        id="apr"
        onClick={handlePrint}
        aria-label="Print"
      >
        <svg className="i" viewBox="0 0 24 24">
          <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" />
        </svg>
        <span>Print</span>
      </button>

      {/* 5. Share */}
      <button
        type="button"
        className="rt-b"
        id="ash"
        onClick={handleShare}
        aria-label="Share"
      >
        <svg className="i" viewBox="0 0 24 24">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        <span>Share</span>
      </button>

      <span className="sp" aria-hidden="true" />

      {/* 6. Routine Matcher */}
      <Link
        className="rt-b rt-b-matcher"
        id="amt"
        href={matcherUrl}
        aria-label="Routine matcher"
      >
        <svg className="i" viewBox="0 0 24 24">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
          <circle cx="9" cy="7" r="4" />
        </svg>
        <span>Routine matcher</span>
      </Link>

      {/* 7. Save to my routine */}
      <button
        type="button"
        className={`rt-b p rt-b-save`}
        id="asv"
        aria-pressed={isSaved}
        onClick={onToggleSave}
        aria-label={isSaved ? "Saved to my routine" : "Save to my routine"}
      >
        <svg className="i" viewBox="0 0 24 24">
          <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          {isSaved && <path d="m9 10 2 2 4-4" />}
        </svg>
        <span>{isSaved ? "Saved to my routine" : "Save to my routine"}</span>
      </button>
    </div>
  );
}

async function exportPngWithinLimit(
  source: HTMLCanvasElement,
  maxBytes: number
): Promise<Blob> {
  let canvas = source;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const blob = await canvasToBlob(canvas);
    if (blob.size <= maxBytes || attempt === 3) return blob;

    const ratio = Math.max(0.72, Math.sqrt(maxBytes / blob.size) * 0.96);
    const reduced = document.createElement("canvas");
    reduced.width = Math.round(canvas.width * ratio);
    reduced.height = Math.round(canvas.height * ratio);
    const context = reduced.getContext("2d");
    if (!context) return blob;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(canvas, 0, 0, reduced.width, reduced.height);
    canvas = reduced;
  }

  return canvasToBlob(canvas);
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode routine image."));
    }, "image/png");
  });
}
