import { useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Download, FileImage, Printer, Share2, CalendarPlus } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { renderRoutinePoster } from "@/lib/poster";
import { renderExamRoutinePoster } from "@/lib/exam-routine-poster";
import { generateICS } from "@/lib/ics";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";

export function ExportBar({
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
  teacherDetails,
  creditText,
  logoUrl,
  isExam = false,
  examTerm,
  allDates,
}: {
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
  teacherDetails?: {
    name: string;
    designation: string;
    email: string;
    number: string;
    department: string;
  };
  creditText?: string;
  logoUrl?: string;
  isExam?: boolean;
  examTerm?: string;
  allDates?: string[];
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const { theme, resolvedTheme } = useTheme();
  const activeTheme = resolvedTheme || theme;

  const isExamMode = isExam || classes.some((c) => !!c.date);

  const poster = async () =>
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
          creditText,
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
          ...(teacher ? { teacher } : {}),
          ...(teacherDetails ? { teacherDetails } : {}),
          ...(creditText ? { creditText } : {}),
          logoUrl: "/icon-512x512.png",
        });

  const fileBase = isExamMode
    ? `exam-routine-${batch}${section && section !== "ALL" ? `-${section}` : ""}`
    : teacher
    ? `routine-teacher-${teacher.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
    : `routine-${batch}-${section}`;

  const downloadImage = async () => {
    setBusy("image");
    try {
      const canvas = await poster();
      const blob = await exportPngWithinLimit(canvas, 4 * 1024 * 1024);
      const link = document.createElement("a");
      link.download = `${fileBase}.png`;
      link.href = URL.createObjectURL(blob);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
    } catch (err: any) {
      console.error(err);
      toast.error(getFriendlyErrorMessage(err, "Could not create the routine image. Please try again."));
    } finally {
      setBusy(null);
    }
  };

  const downloadPdf = async () => {
    setBusy("pdf");
    try {
      const canvas = await poster();
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? "landscape" : "portrait",
        unit: "px",
        format: [canvas.width, canvas.height],
        compress: true, // Use internal jsPDF compression
      });
      // Convert to JPEG with 0.8 quality to drastically reduce file size (down to ~1-2MB from 15MB PNG)
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.8), "JPEG", 0, 0, canvas.width, canvas.height);
      pdf.save(`${fileBase}.pdf`);
    } catch (err: any) {
      console.error(err);
      toast.error(getFriendlyErrorMessage(err, "Could not create the routine PDF. Please try again."));
    } finally {
      setBusy(null);
    }
  };

  const downloadIcs = () => {
    setBusy("ics");
    try {
      const icsData = generateICS(classes, batch, section);
      const blob = new Blob([icsData], { type: "text/calendar;charset=utf-8" });
      const link = document.createElement("a");
      link.download = `${fileBase}.ics`;
      link.href = URL.createObjectURL(blob);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
    } catch (err: any) {
      console.error(err);
      toast.error(getFriendlyErrorMessage(err, "Could not create calendar file. Please try again."));
    } finally {
      setBusy(null);
    }
  };

  const print = async () => {
    setBusy("print");
    try {
      const canvas = await poster();
      const dataUrl = canvas.toDataURL("image/png");
      const win = window.open("", "_blank");
      if (!win) throw new Error("Could not open print window. Please allow popups.");
      win.document.write(`
        <html>
          <head>
            <title>Print Routine</title>
            <style>
              @page { size: landscape; margin: 0; }
              body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
              img { max-width: 100%; max-height: 100vh; object-fit: contain; }
            </style>
          </head>
          <body>
            <img src="${dataUrl}" onload="window.print(); window.close();" />
          </body>
        </html>
      `);
      win.document.close();
    } catch (err: any) {
      console.error(err);
      toast.error(getFriendlyErrorMessage(err, "Could not print the routine. Please check printer settings."));
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    const url = window.location.href;
    const title = teacher
      ? `Class Routine — ${teacher}`
      : `Class Routine — Batch ${batch} Section ${section}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* user cancelled — fall through to copy */
      }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  };

  const buttonClass =
    "flex-shrink-0 inline-flex items-center justify-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] transition-colors hover:bg-[var(--sub)] disabled:opacity-50 snap-start shadow-xs";

  return (
    <div className="flex overflow-x-auto sm:flex-wrap gap-2 sm:gap-3 print:hidden pb-2 sm:pb-0 snap-x [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      <button className={buttonClass} onClick={downloadImage} disabled={busy !== null}>
        <FileImage className="h-4 w-4 opacity-70" />
        {busy === "image" ? "Rendering..." : "Save Image"}
      </button>
      <button className={buttonClass} onClick={downloadPdf} disabled={busy !== null}>
        <Download className="h-4 w-4 opacity-70" />
        {busy === "pdf" ? "Rendering..." : "Save PDF"}
      </button>
      <button className={buttonClass} onClick={downloadIcs} disabled={busy !== null}>
        <CalendarPlus className="h-4 w-4 opacity-70" />
        {busy === "ics" ? "Processing..." : "Add to Calendar"}
      </button>
      <button className={buttonClass} onClick={print} disabled={busy !== null}>
        <Printer className="h-4 w-4 opacity-70" />
        {busy === "print" ? "Preparing..." : "Print"}
      </button>
      <button className={buttonClass} onClick={share}>
        <Share2 className="h-4 w-4 opacity-70" />
        Share
      </button>
    </div>
  );
}

async function exportPngWithinLimit(
  source: HTMLCanvasElement,
  maxBytes: number,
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
