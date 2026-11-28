"use client";

import { useEffect, useState, useRef, memo } from "react";
import {
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  Layers,
  AlertCircle,
  Plus,
  Eye,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  BookOpen,
  ScrollText,
} from "lucide-react";

export interface AttachedPdfItem {
  id: string;
  name: string;
  sizeStr: string;
  pageCount: number;
  bytes: Uint8Array;
}

export interface AttachedPdfViewerProps {
  bytes?: Uint8Array;
  fileName?: string;
  pageCount?: number;
  sizeStr?: string;

  items?: AttachedPdfItem[];
  activeId?: string;
  onSelectId?: (id: string) => void;
  onAddMore?: () => void;

  startPageNumber?: number;
  watermarkText?: string;
  onRemove?: () => void;
  onRemoveItem?: (id: string) => void;
  onChangePdf?: () => void;
  onDownloadMerged?: () => void;
  isMerging?: boolean;
}

// Single rendered PDF page sheet using HTML5 Canvas - Full A4 proportions
const PdfPageSheet = memo(function PdfPageSheet({
  doc,
  pageNum,
  displayPageNum,
  totalDisplayPages,
  watermarkText,
  zoomScale = 1.0,
}: {
  doc: any;
  pageNum: number;
  displayPageNum: number;
  totalDisplayPages?: number;
  watermarkText?: string;
  zoomScale?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<number>(1.4142);

  useEffect(() => {
    let isCancelled = false;
    let renderTask: any = null;

    async function renderPage() {
      if (!doc || !canvasRef.current) return;
      try {
        const page = await doc.getPage(pageNum);
        if (isCancelled) return;

        const unscaledViewport = page.getViewport({ scale: 1.0 });
        const ratio = (unscaledViewport.height || 842) / (unscaledViewport.width || 595);
        setAspectRatio(ratio);

        // Standard A4 width is 794px at 96 DPI. Render at 2.0x for retina clarity.
        const baseWidth = 794;
        const renderScale = (baseWidth / (unscaledViewport.width || 595)) * 2.0;
        const viewport = page.getViewport({ scale: renderScale });

        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) return;

        // Clean white paper background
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

  // Max width of 794px is exact A4 at 96 DPI
  const targetWidthPx = Math.round(794 * zoomScale);
  const minHeightPx = Math.round(targetWidthPx * (aspectRatio || 1.4142));

  return (
    <div
      className="relative shrink-0 bg-white shadow-2xl rounded-sm border border-neutral-300 dark:border-neutral-800 transition-all select-none overflow-hidden"
      style={{
        width: "100%",
        maxWidth: `${targetWidthPx}px`,
        minHeight: rendered ? undefined : `${minHeightPx}px`,
      }}
    >
      {/* Page number pill */}
      <div className="absolute top-3 left-3 px-3 py-1 bg-black/80 backdrop-blur-md text-white text-xs font-bold rounded-lg shadow-lg z-10 flex items-center gap-1.5 pointer-events-none">
        <Eye className="w-3.5 h-3.5 text-emerald-400" />
        <span>Page {displayPageNum}</span>
      </div>

      {/* Discrete bottom watermark */}
      <div className="absolute bottom-2.5 right-4 text-[11px] text-slate-400 font-medium z-10 pointer-events-none select-none bg-white/80 px-2 py-0.5 rounded shadow-xs">
        {watermarkText || "Edited By DIUSync.com/coverpage"}
      </div>

      {!rendered && !error && (
        <div
          className="w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-neutral-900 gap-3"
          style={{ height: `${minHeightPx}px` }}
        >
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
          <span className="text-xs text-slate-500 font-medium">Rendering A4 Page {displayPageNum}...</span>
        </div>
      )}

      {error && (
        <div
          className="w-full flex flex-col items-center justify-center bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 gap-2 p-8 text-center"
          style={{ minHeight: "360px" }}
        >
          <AlertCircle className="w-8 h-8 text-amber-500" />
          <span className="text-sm font-bold">Page {displayPageNum} preview unavailable</span>
          <span className="text-xs text-slate-500">{error}</span>
        </div>
      )}

      {/* The full-width A4 canvas */}
      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "auto",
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
  items,
  activeId,
  onSelectId,
  onAddMore,
  startPageNumber = 2,
  watermarkText = "Edited By DIUSync.com/coverpage",
  onRemove,
  onRemoveItem,
  onChangePdf,
  onDownloadMerged,
  isMerging = false,
}: AttachedPdfViewerProps) {
  // Determine current active item
  const currentItem: AttachedPdfItem | null = items && items.length > 0
    ? items.find((i) => i.id === activeId) || items[0]
    : bytes
    ? {
        id: "single",
        name: fileName || "Attached Document.pdf",
        sizeStr: sizeStr || "",
        pageCount: pageCount || 1,
        bytes,
      }
    : null;

  const activeBytes = currentItem?.bytes;
  const [doc, setDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Viewer options: Zoom and View Mode
  const [zoomScale, setZoomScale] = useState<number>(1.0);
  const [viewMode, setViewMode] = useState<"continuous" | "single">("continuous");
  const [singlePageIndex, setSinglePageIndex] = useState<number>(1);

  useEffect(() => {
    let isCancelled = false;

    async function loadDocument() {
      if (!activeBytes || activeBytes.length === 0) return;
      setLoading(true);
      setLoadError(null);
      setSinglePageIndex(1);

      try {
        const pdfjs = await import("pdfjs-dist");
        if (typeof window !== "undefined") {
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        }

        const loadingTask = pdfjs.getDocument({
          data: activeBytes.slice(0),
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
  }, [activeBytes]);

  const numPages = doc?.numPages || currentItem?.pageCount || 1;
  const pageIndices = Array.from({ length: numPages }, (_, i) => i + 1);

  // Compute offset for page numbering across multiple documents
  let pageOffset = startPageNumber;
  if (items && items.length > 0 && currentItem) {
    const currentIndex = items.findIndex((i) => i.id === currentItem.id);
    for (let i = 0; i < currentIndex; i++) {
      pageOffset += items[i].pageCount;
    }
  }

  const totalPagesAll = (items && items.length > 0)
    ? items.reduce((acc, it) => acc + it.pageCount, 0)
    : numPages;

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Multi-document switcher tabs (if more than 1 PDF attached) */}
      {items && items.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {items.map((item) => {
            const isSelected = item.id === (currentItem?.id || items[0].id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectId?.(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap border cursor-pointer ${
                  isSelected
                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40 shadow-xs"
                    : "bg-[var(--card)] text-[var(--mut)] hover:text-[var(--fg)] border-[var(--bd)]"
                }`}
              >
                <FileText className="w-4 h-4 text-red-500 shrink-0" />
                <span className="truncate max-w-[180px]">{item.name}</span>
                <span className="opacity-75 font-normal">({item.pageCount}p)</span>
              </button>
            );
          })}
          {onAddMore && (
            <button
              type="button"
              onClick={onAddMore}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--sub)] hover:bg-[var(--card)] text-[var(--fg)] border border-[var(--bd)] transition-all whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-500" />
              <span>Add PDF</span>
            </button>
          )}
        </div>
      )}

      {/* Controls & Details Bar */}
      <div className="flex items-center justify-between gap-3 p-3.5 bg-[var(--card)] rounded-2xl border border-[var(--bd)] flex-wrap shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-red-500" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm text-[var(--fg)] truncate max-w-[300px]" title={currentItem?.name}>
              {currentItem?.name}
            </div>
            <div className="text-xs text-[var(--mut)]">
              {currentItem?.sizeStr ? `${currentItem.sizeStr} · ` : ""}
              {numPages} {numPages === 1 ? "page" : "pages"} (A4)
              {items && items.length > 1 ? ` · File ${items.findIndex(i => i.id === currentItem?.id) + 1} of ${items.length}` : ""}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Zoom controls */}
          <div className="flex items-center border border-[var(--bd)] rounded-xl overflow-hidden bg-[var(--sub)] p-0.5">
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.max(0.6, Math.round((z - 0.15) * 100) / 100))}
              disabled={zoomScale <= 0.6}
              className="w-7 h-7 flex items-center justify-center text-[var(--fg)] hover:bg-[var(--card)] rounded-lg transition-all disabled:opacity-40 cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomScale(1.0)}
              className="px-2 text-xs font-bold text-[var(--fg)] hover:text-emerald-500 cursor-pointer transition-colors"
              title="Reset zoom to 100% (A4)"
            >
              {Math.round(zoomScale * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.min(1.6, Math.round((z + 0.15) * 100) / 100))}
              disabled={zoomScale >= 1.6}
              className="w-7 h-7 flex items-center justify-center text-[var(--fg)] hover:bg-[var(--card)] rounded-lg transition-all disabled:opacity-40 cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* View mode toggle: Continuous scroll vs Single page */}
          <div className="flex items-center border border-[var(--bd)] rounded-xl overflow-hidden bg-[var(--sub)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("continuous")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "continuous"
                  ? "bg-[var(--pri)] text-[var(--onpri)] shadow-xs"
                  : "text-[var(--mut)] hover:text-[var(--fg)]"
              }`}
              title="View all pages in continuous A4 paper stream"
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>Scroll</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("single")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "single"
                  ? "bg-[var(--pri)] text-[var(--onpri)] shadow-xs"
                  : "text-[var(--mut)] hover:text-[var(--fg)]"
              }`}
              title="View one page at a time with page switcher"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>1 Page</span>
            </button>
          </div>

          {onAddMore && (!items || items.length <= 1) && (
            <button
              type="button"
              onClick={onAddMore}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-[var(--bd)] bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--sub)] transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add PDF</span>
            </button>
          )}

          {currentItem && onRemoveItem && items && items.length > 1 && (
            <button
              type="button"
              onClick={() => onRemoveItem(currentItem.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-red-500/20 text-red-500 hover:bg-red-500/10 transition-all cursor-pointer"
              title="Remove this PDF"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          )}

          {onRemove && (!items || items.length <= 1) && (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-red-500/20 text-red-500 hover:bg-red-500/10 transition-all cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all cursor-pointer disabled:opacity-50"
              title={`Download Cover Page + Attached Documents (${totalPagesAll + 1} pages)`}
            >
              {isMerging ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Layers className="w-3.5 h-3.5" />
              )}
              <span>Download Merged ({totalPagesAll + 1}p)</span>
            </button>
          )}
        </div>
      </div>

      {/* Single Page Pagination Bar (if in Single Page mode) */}
      {viewMode === "single" && numPages > 1 && (
        <div className="flex items-center justify-center gap-3 py-2 px-4 bg-[var(--card)] rounded-xl border border-[var(--bd)] shadow-xs">
          <button
            type="button"
            onClick={() => setSinglePageIndex((p) => Math.max(1, p - 1))}
            disabled={singlePageIndex <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--bd)] hover:bg-[var(--sub)] disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>
          <div className="text-xs font-bold text-[var(--fg)]">
            Page {pageOffset + singlePageIndex - 1} <span className="text-[var(--mut)] font-normal">({singlePageIndex} of {numPages})</span>
          </div>
          <button
            type="button"
            onClick={() => setSinglePageIndex((p) => Math.min(numPages, p + 1))}
            disabled={singlePageIndex >= numPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--bd)] hover:bg-[var(--sub)] disabled:opacity-30 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pages Container - Full A4 scrollable stream */}
      <div className="flex flex-col items-center gap-8 w-full max-h-[85vh] overflow-y-auto p-4 md:p-8 bg-neutral-900/60 dark:bg-neutral-950/80 rounded-2xl border border-[var(--bd)] shadow-inner scroll-smooth">
        {loading && (
          <div className="py-24 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-10 h-10 animate-spin text-emerald-500 mb-3" />
            <div className="font-bold text-sm text-[var(--fg)]">
              Rendering Attached PDF in A4...
            </div>
            <div className="text-xs text-[var(--mut)] mt-1">
              Rendering {numPages} pages into crystal-clear A4 sheets
            </div>
          </div>
        )}

        {loadError && (
          <div className="py-16 px-6 flex flex-col items-center justify-center text-center max-w-md bg-amber-500/10 border border-amber-500/20 rounded-2xl">
            <AlertCircle className="w-10 h-10 text-amber-500 mb-3" />
            <div className="font-bold text-sm text-[var(--fg)]">
              Preview Could Not Be Rendered
            </div>
            <div className="text-xs text-[var(--mut)] mt-1 mb-4">
              {loadError}. Your PDF is still fully attached and will be merged cleanly when downloading.
            </div>
            {onDownloadMerged && (
              <button
                type="button"
                onClick={onDownloadMerged}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Download Merged PDF ({totalPagesAll + 1}p)
              </button>
            )}
          </div>
        )}

        {!loading && !loadError && doc && (
          <>
            {viewMode === "continuous" ? (
              // All pages rendered as full A4 paper sheets
              pageIndices.map((p) => (
                <PdfPageSheet
                  key={`${currentItem?.id || "doc"}-page-${p}`}
                  doc={doc}
                  pageNum={p}
                  displayPageNum={pageOffset + p - 1}
                  totalDisplayPages={totalPagesAll + 1}
                  watermarkText={watermarkText}
                  zoomScale={zoomScale}
                />
              ))
            ) : (
              // Single page mode
              <PdfPageSheet
                key={`${currentItem?.id || "doc"}-single-${singlePageIndex}`}
                doc={doc}
                pageNum={singlePageIndex}
                displayPageNum={pageOffset + singlePageIndex - 1}
                totalDisplayPages={totalPagesAll + 1}
                watermarkText={watermarkText}
                zoomScale={zoomScale}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
