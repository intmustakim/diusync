"use client";

import { useEffect, useState, useRef, memo } from "react";
import { FileText, Loader2, RefreshCw, Trash2, Layers, AlertCircle, Plus, Eye } from "lucide-react";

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

// Single rendered PDF page sheet using HTML5 Canvas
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
    <div
      className="relative w-full max-w-[660px] bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-300 dark:border-neutral-800 transition-shadow"
      style={{ aspectRatio: "1 / 1.414" }}
    >
      {/* Page number pill */}
      <div className="absolute top-3 left-3 px-2.5 py-1 bg-black/75 backdrop-blur-md text-white text-[11px] font-bold rounded-lg shadow-md z-10 flex items-center gap-1.5">
        <Eye className="w-3 h-3 text-emerald-400" />
        <span>Page {displayPageNum}</span>
      </div>

      {/* Discrete bottom watermark */}
      <div className="absolute bottom-2.5 right-3 text-[10px] text-slate-400 font-medium z-10 pointer-events-none select-none">
        {watermarkText || "Edited By DIUSync.com/coverpage"}
      </div>

      {!rendered && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 dark:bg-neutral-900 gap-2">
          <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
          <span className="text-xs text-slate-500 font-medium">Rendering Page {displayPageNum}...</span>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 gap-2 p-4 text-center">
          <AlertCircle className="w-7 h-7 text-amber-500" />
          <span className="text-xs font-semibold">Page {displayPageNum} preview unavailable</span>
          <span className="text-[11px] text-slate-500">{error}</span>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="w-full h-full block object-contain"
        style={{ display: rendered ? "block" : "none" }}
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

  useEffect(() => {
    let isCancelled = false;

    async function loadDocument() {
      if (!activeBytes || activeBytes.length === 0) return;
      setLoading(true);
      setLoadError(null);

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
    <div className="w-full flex flex-col gap-4">
      {/* Multi-document switcher tabs (if more than 1 PDF attached) */}
      {items && items.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {items.map((item, idx) => {
            const isSelected = item.id === (currentItem?.id || items[0].id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectId?.(item.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border ${
                  isSelected
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30 shadow-sm"
                    : "bg-[var(--card)] text-[var(--mut)] hover:text-[var(--fg)] border-[var(--bd)]"
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-red-500" />
                <span className="truncate max-w-[150px]">{item.name}</span>
                <span className="opacity-75 font-normal">({item.pageCount}p)</span>
              </button>
            );
          })}
          {onAddMore && (
            <button
              type="button"
              onClick={onAddMore}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--sub)] hover:bg-[var(--card)] text-[var(--fg)] border border-[var(--bd)] transition-all whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add PDF</span>
            </button>
          )}
        </div>
      )}

      {/* Controls Bar */}
      <div className="flex items-center justify-between gap-3 p-3.5 bg-[var(--card)] rounded-2xl border border-[var(--bd)] flex-wrap shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-red-500" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm text-[var(--fg)] truncate max-w-[280px]" title={currentItem?.name}>
              {currentItem?.name}
            </div>
            <div className="text-xs text-[var(--mut)]">
              {currentItem?.sizeStr ? `${currentItem.sizeStr} · ` : ""}
              {numPages} {numPages === 1 ? "page" : "pages"}
              {items && items.length > 1 ? ` (File ${items.findIndex(i => i.id === currentItem?.id) + 1} of ${items.length})` : ""}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onAddMore && (!items || items.length <= 1) && (
            <button
              type="button"
              onClick={onAddMore}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-[var(--bd)] bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--sub)] transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add another PDF</span>
            </button>
          )}

          {onChangePdf && (!items || items.length <= 1) && (
            <button
              type="button"
              onClick={onChangePdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-[var(--bd)] bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--sub)] transition-all cursor-pointer"
              title="Select a different PDF file"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Change PDF</span>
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
              title={`Download Cover Page + All Attached Documents (${totalPagesAll + 1} pages)`}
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

      {/* Pages Container - smooth vertical scroll of canvas-rendered pages */}
      <div className="flex flex-col items-center gap-6 w-full max-h-[820px] overflow-y-auto p-4 md:p-6 bg-neutral-900/40 dark:bg-neutral-950/70 rounded-2xl border border-[var(--bd)] shadow-inner">
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-10 h-10 animate-spin text-emerald-500 mb-3" />
            <div className="font-bold text-sm text-[var(--fg)]">
              Rendering Attached PDF...
            </div>
            <div className="text-xs text-[var(--mut)] mt-1">
              Rendering {numPages} pages into live preview sheets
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
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold"
              >
                Download Merged PDF ({totalPagesAll + 1}p)
              </button>
            )}
          </div>
        )}

        {!loading &&
          !loadError &&
          doc &&
          pageIndices.map((p) => (
            <PdfPageSheet
              key={`${currentItem?.id || "doc"}-page-${p}`}
              doc={doc}
              pageNum={p}
              displayPageNum={pageOffset + p - 1}
              watermarkText={watermarkText}
            />
          ))}
      </div>
    </div>
  );
}
