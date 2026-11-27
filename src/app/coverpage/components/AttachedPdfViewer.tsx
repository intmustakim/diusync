"use client";

import { useEffect, useState, useRef, memo } from "react";
import { FileText, Loader2, RefreshCw, Trash2, Layers, AlertCircle } from "lucide-react";

interface AttachedPdfViewerProps {
  bytes: Uint8Array;
  fileName: string;
  pageCount: number;
  sizeStr?: string;
  startPageNumber?: number;
  watermarkText?: string;
  onRemove?: () => void;
  onChangePdf?: () => void;
  onDownloadMerged?: () => void;
  isMerging?: boolean;
}

// Single rendered PDF page sheet
const PdfPageSheet = memo(function PdfPageSheet({
  doc,
  pageNum,
  displayPageNum,
  watermarkText,
}: {
  doc: any;
  pageNum: number;
  displayPageNum: number;
  watermarkText?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let renderTask: any = null;

    async function renderPage() {
      if (!doc || !canvasRef.current) return;
      try {
        const page = await doc.getPage(pageNum);
        if (isCancelled) return;

        const unscaledViewport = page.getViewport({ scale: 1.0 });
        // Target 794px width (standard A4 at 96 DPI) scaled up by 1.5 for retina sharpness
        const renderScale = (794 / (unscaledViewport.width || 595)) * 1.5;
        const viewport = page.getViewport({ scale: renderScale });

        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) return;

        // White background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
        });

        await renderTask.promise;
        if (!isCancelled) {
          setRendered(true);
        }
      } catch (err: any) {
        if (err?.name !== "RenderingCancelledException") {
          console.error(`Error rendering PDF page ${pageNum}:`, err);
          if (!isCancelled) setError(err?.message || "Failed to render page");
        }
      }
    }

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTask && renderTask.cancel) {
        try {
          renderTask.cancel();
        } catch (_) {}
      }
    };
  }, [doc, pageNum]);

  return (
    <div className="pdf-attached-page-sheet" data-page-number={displayPageNum}>
      <div className="pdf-page-number-tag">Page {displayPageNum}</div>
      <div className="paper-watermark">
        {watermarkText || "Edited By DIUSync.com/coverpage"}
      </div>

      {!rendered && !error && (
        <div className="pdf-page-loading-skeleton">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          <span className="text-xs text-slate-500 font-medium">Rendering Page {displayPageNum}...</span>
        </div>
      )}

      {error && (
        <div className="pdf-page-error">
          <AlertCircle className="w-6 h-6 text-amber-500" />
          <span className="text-xs text-slate-600">Page {displayPageNum} preview unavailable</span>
        </div>
      )}

      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "100%",
          display: rendered ? "block" : "none",
        }}
      />
    </div>
  );
});

export function AttachedPdfViewer({
  bytes,
  fileName,
  pageCount,
  sizeStr,
  startPageNumber = 2,
  watermarkText = "Edited By DIUSync.com/coverpage",
  onRemove,
  onChangePdf,
  onDownloadMerged,
  isMerging = false,
}: AttachedPdfViewerProps) {
  const [doc, setDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadDocument() {
      if (!bytes || bytes.length === 0) return;
      setLoading(true);
      setLoadError(null);

      try {
        // Dynamically import pdfjs-dist only on client side
        const pdfjs = await import("pdfjs-dist");
        if (typeof window !== "undefined") {
          // Use locally served worker file
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        }

        const loadingTask = pdfjs.getDocument({
          data: bytes.slice(0),
          cMapUrl: "https://unpkg.com/pdfjs-dist@legacy/cmaps/",
          cMapPacked: true,
        });

        const loadedDoc = await loadingTask.promise;
        if (!isCancelled) {
          setDoc(loadedDoc);
          setLoading(false);
        }
      } catch (err: any) {
        console.error("PDF.js load error:", err);
        if (!isCancelled) {
          setLoadError(err?.message || "Could not parse attached PDF");
          setLoading(false);
        }
      }
    }

    loadDocument();

    return () => {
      isCancelled = true;
    };
  }, [bytes]);

  const numPages = doc?.numPages || pageCount || 1;
  const pageIndices = Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <div className="attached-pdf-full-wrapper">
      {/* Controls Bar matching reference website */}
      <div className="attached-pdf-controls-bar">
        <div className="attached-pdf-controls-info">
          <div className="attached-pdf-icon-badge">
            <FileText className="w-5 h-5 text-red-500" />
          </div>
          <div className="min-w-0">
            <div className="attached-filename" title={fileName}>
              {fileName}
            </div>
            <div className="attached-metainfo">
              {sizeStr ? `${sizeStr} • ` : ""}
              {numPages} {numPages === 1 ? "page" : "pages"} • Ready to merge
            </div>
          </div>
        </div>

        <div className="attached-pdf-controls-actions">
          {onChangePdf && (
            <button
              type="button"
              onClick={onChangePdf}
              className="cp-ctrl-btn secondary"
              title="Select a different PDF file"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Change PDF</span>
            </button>
          )}

          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="cp-ctrl-btn danger"
              title="Remove attached PDF"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          )}

          {onDownloadMerged && (
            <button
              type="button"
              onClick={onDownloadMerged}
              disabled={isMerging}
              className="cp-ctrl-btn primary"
              title={`Download Merged PDF (${numPages + 1} pages)`}
            >
              {isMerging ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Layers className="w-3.5 h-3.5" />
              )}
              <span>Download Merged ({numPages + 1}p)</span>
            </button>
          )}
        </div>
      </div>

      {/* Pages Container */}
      <div className="attached-pdf-pages-container">
        {loading && (
          <div className="attached-pdf-loading-box">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-2" />
            <div className="font-semibold text-slate-800 dark:text-slate-100">
              Rendering Attached PDF...
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Rendering {pageCount} pages into live preview sheets
            </div>
          </div>
        )}

        {loadError && (
          <div className="attached-pdf-error-box">
            <AlertCircle className="w-8 h-8 text-amber-500 mb-2" />
            <div className="font-semibold text-slate-800 dark:text-slate-100">
              Preview Could Not Be Rendered
            </div>
            <div className="text-xs text-slate-500 mt-1 mb-3">
              {loadError}. Your PDF is still attached and will be merged properly on export.
            </div>
            {onDownloadMerged && (
              <button
                type="button"
                onClick={onDownloadMerged}
                className="cp-btn primary text-xs py-1.5 px-3"
              >
                Download Merged PDF
              </button>
            )}
          </div>
        )}

        {!loading &&
          !loadError &&
          doc &&
          pageIndices.map((p) => (
            <PdfPageSheet
              key={p}
              doc={doc}
              pageNum={p}
              displayPageNum={startPageNumber + p - 1}
              watermarkText={watermarkText}
            />
          ))}
      </div>
    </div>
  );
}
