import { useState } from "react";
import { toast } from "sonner";
import { Download, FileImage, Printer, Share2 } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { renderRoutinePoster } from "@/lib/poster";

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
}) {
  const [busy, setBusy] = useState<string | null>(null);

  const poster = async () =>
    renderRoutinePoster({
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
      ...(logoUrl ? { logoUrl } : {}),
    });

  const fileBase = teacher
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
      toast.error(err.message || "Could not create the routine image.");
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
      });
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(`${fileBase}.pdf`);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Could not create the routine PDF.");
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
    "inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-60";

  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button className={buttonClass} onClick={downloadImage} disabled={busy !== null}>
        <FileImage className="h-4 w-4" />
        {busy === "image" ? "Rendering..." : "Download Image"}
      </button>
      <button className={buttonClass} onClick={downloadPdf} disabled={busy !== null}>
        <Download className="h-4 w-4" />
        {busy === "pdf" ? "Rendering..." : "Download PDF"}
      </button>
      <button className={buttonClass} onClick={() => window.print()}>
        <Printer className="h-4 w-4" />
        Print
      </button>
      <button className={buttonClass} onClick={share}>
        <Share2 className="h-4 w-4" />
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
