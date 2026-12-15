"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, ExternalLink, RefreshCw, FileText } from "lucide-react";

interface MobilePdfCanvasViewerProps {
  url: string;
  title?: string;
}

export function MobilePdfCanvasViewer({ url, title }: MobilePdfCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [retryTick, setRetryTick] = useState(0);
  const pdfDocRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!url || !container) return;

    setLoading(true);
    setError(null);
    setNumPages(0);
    container.innerHTML = "";

    async function loadAndRender() {
      try {
        const res = await fetch(url, { cache: "no-store" });
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        if (!res.ok || ct.includes("application/json")) {
          let errMsg = `Failed to load PDF (${res.status})`;
          try {
            const j = await res.json();
            if (j?.error) errMsg = j.error;
          } catch {}
          throw new Error(errMsg);
        }

        const buf = await res.arrayBuffer();
        if (cancelled) return;

        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const doc = await pdfjs.getDocument({
          data: new Uint8Array(buf),
          cMapUrl: "https://unpkg.com/pdfjs-dist@legacy/cmaps/",
          cMapPacked: true,
        }).promise;

        if (cancelled) {
          (doc as any).destroy?.();
          return;
        }

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoading(false);

        const wrapWidth = Math.min(820, Math.max(280, (container?.clientWidth || window.innerWidth - 32) - 16));
        const dpr = Math.min(2, window.devicePixelRatio || 1);

        for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
          if (cancelled) break;
          const page = await doc.getPage(pageNum);
          const unscaledVp = page.getViewport({ scale: 1 });
          const fitScale = wrapWidth / unscaledVp.width;
          const renderVp = page.getViewport({ scale: fitScale * dpr });

          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(renderVp.width);
          canvas.height = Math.floor(renderVp.height);
          canvas.style.width = `${Math.floor(wrapWidth)}px`;
          canvas.style.height = `${Math.floor(unscaledVp.height * fitScale)}px`;
          canvas.style.display = "block";
          canvas.style.margin = "0 auto 12px";
          canvas.style.borderRadius = "10px";
          canvas.style.background = "#ffffff";
          canvas.style.boxShadow = "0 4px 16px rgba(0, 0, 0, 0.14)";

          const ctx = canvas.getContext("2d");
          if (ctx && container) {
            container.appendChild(canvas);
            await page.render({
              canvas,
              canvasContext: ctx,
              viewport: renderVp,
            }).promise;
          }
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || "Could not render PDF on this device.");
          setLoading(false);
        }
      }
    }

    loadAndRender();

    return () => {
      cancelled = true;
      try {
        pdfDocRef.current?.destroy?.();
      } catch {}
      pdfDocRef.current = null;
    };
  }, [url, retryTick]);

  return (
    <div className="w-full flex flex-col gap-2.5 p-2">
      {/* Compact Top Utility Bar */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[var(--sub)] border border-[var(--bd)] text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)] truncate">
          <FileText className="w-3.5 h-3.5 text-teal-500 shrink-0" />
          {loading
            ? "Loading PDF..."
            : error
            ? "PDF Preview"
            : `${numPages} ${numPages === 1 ? "page" : "pages"}`}
        </span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--pri)] text-[var(--onpri)] font-bold text-[11px] shrink-0"
        >
          <ExternalLink className="w-3 h-3" />
          Open PDF
        </a>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-14 gap-3 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin text-teal-500" />
          <span className="text-xs font-semibold">Rendering {title || "question paper"}...</span>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center py-10 px-4 text-center gap-3 rounded-xl border border-dashed border-[var(--bd)] bg-[var(--sub)]">
          <p className="text-xs font-semibold text-red-400">{error}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRetryTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--bd)] text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--pri)] text-[var(--onpri)] text-xs font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open PDF
            </a>
          </div>
        </div>
      )}

      <div ref={containerRef} className="w-full overflow-x-hidden" />
    </div>
  );
}
