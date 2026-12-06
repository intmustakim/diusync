"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckCircle2,
  Download,
  Eraser,
  Eye,
  FilePlus2,
  Highlighter,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Palette,
  Redo2,
  RefreshCw,
  Ruler,
  Strikethrough,
  Table2,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import {
  A4_HEIGHT_PX,
  A4_WIDTH_PX,
  DEFAULT_DOC_MARGINS,
  splitHtmlIntoPages,
  type DocPageMargins,
} from "./docx-utils";

export interface DocxEditorPanelProps {
  docId: string;
  fileName: string;
  html: string;
  margins: DocPageMargins;
  originalMargins?: DocPageMargins;
  defaultFontFamily?: string;
  defaultFontSizePt?: number;
  isDirty?: boolean;
  isSyncing?: boolean;
  onChangeHtml: (html: string) => void;
  onChangeMargins: (margins: DocPageMargins) => void;
  onRename: (name: string) => void;
  onSyncAndPreview: () => void;
  onDownloadDocx: () => void;
}

const FONT_FAMILIES = [
  "Calibri",
  "Times New Roman",
  "Arial",
  "Georgia",
  "Geist",
  "Noto Sans Bengali",
  "Courier New",
];

const FONT_SIZES_PT = [9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36];

const TEXT_COLORS = [
  { label: "Black", hex: "#111827" },
  { label: "Slate", hex: "#475569" },
  { label: "Red", hex: "#dc2626" },
  { label: "Blue", hex: "#2563eb" },
  { label: "Green", hex: "#16a34a" },
  { label: "Purple", hex: "#7c3aed" },
];

const HIGHLIGHT_COLORS = [
  { label: "Yellow", hex: "#fef08a" },
  { label: "Green", hex: "#bbf7d0" },
  { label: "Cyan", hex: "#a5f3fc" },
  { label: "Pink", hex: "#f5d0fe" },
  { label: "Blue", hex: "#bfdbfe" },
  { label: "Clear", hex: "transparent" },
];

function pxToInches(px: number): string {
  return (px / 96).toFixed(2);
}

interface EditableA4SheetProps {
  pageIndex: number;
  totalPages: number;
  initialHtml: string;
  syncVersion: number;
  margins: DocPageMargins;
  defaultFontFamily: string;
  defaultFontSizePt: number;
  paperScale: number;
  showGuides: boolean;
  isActive: boolean;
  canDelete: boolean;
  registerEl: (index: number, el: HTMLDivElement | null) => void;
  onFocusPage: (index: number) => void;
  onInputPage: (index: number, html: string) => void;
  onSaveSelection: (index: number) => void;
  onSelectImg: (img: HTMLImageElement | null, pageIdx: number) => void;
  onAddPageAfter: (index: number) => void;
  onDeletePage: (index: number) => void;
  onReflow: () => void;
}

function EditableA4Sheet({
  pageIndex,
  totalPages,
  initialHtml,
  syncVersion,
  margins,
  defaultFontFamily,
  defaultFontSizePt,
  paperScale,
  showGuides,
  isActive,
  canDelete,
  registerEl,
  onFocusPage,
  onInputPage,
  onSaveSelection,
  onSelectImg,
  onAddPageAfter,
  onDeletePage,
  onReflow,
}: EditableA4SheetProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [sheetHeight, setSheetHeight] = useState(A4_HEIGHT_PX);

  useEffect(() => {
    registerEl(pageIndex, sheetRef.current);
    return () => registerEl(pageIndex, null);
  }, [pageIndex, registerEl]);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    if (el.innerHTML !== initialHtml) {
      el.innerHTML = initialHtml || "<p><br /></p>";
    }
    setSheetHeight(Math.max(A4_HEIGHT_PX, el.scrollHeight || A4_HEIGHT_PX));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncVersion, pageIndex]);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const updateH = () => {
      setSheetHeight(Math.max(A4_HEIGHT_PX, el.scrollHeight || A4_HEIGHT_PX));
    };
    updateH();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateH);
    ro.observe(el);
    return () => ro.disconnect();
  }, [margins, syncVersion]);

  const isOverflowing = sheetHeight > A4_HEIGHT_PX + 24;

  return (
    <div
      className="flex flex-col items-center w-full"
      style={{ maxWidth: `${Math.round(A4_WIDTH_PX * paperScale)}px`, margin: "0 auto" }}
    >
      {/* Per-page header bar cleanly separating sheets */}
      <div className="cp-de-sheet-hdr w-full">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`cp-de-sheet-badge ${isActive ? "active" : ""}`}>
            Page {pageIndex + 1} of {totalPages}
          </span>
          <span className="text-[var(--mut)] font-mono text-[11px] font-semibold hidden sm:inline">
            A4 · {pxToInches(margins.top)}&quot; / {pxToInches(margins.left)}&quot;
          </span>
          {isOverflowing && (
            <button
              type="button"
              onClick={onReflow}
              className="cp-de-sheet-badge cursor-pointer hover:opacity-80"
              style={{
                borderColor: "rgba(217,119,6,0.45)",
                color: "#d97706",
              }}
              title="Content exceeds 1 A4 sheet height — click to split cleanly onto next page"
            >
              <RefreshCw className="w-3 h-3" />
              Split Overflow
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onAddPageAfter(pageIndex)}
            className="cp-de-ib"
            style={{
              height: "26px",
              padding: "0 8px",
              border: "1px solid var(--bd)",
              background: "var(--card)",
              fontSize: "11px",
            }}
            title={`Insert blank page after Page ${pageIndex + 1}`}
          >
            <FilePlus2 className="w-3 h-3 mr-1" />+ Page
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={() => onDeletePage(pageIndex)}
              className="cp-de-ib"
              style={{
                height: "26px",
                minWidth: "26px",
                border: "1px solid var(--bd)",
                background: "var(--card)",
              }}
              title={`Remove Page ${pageIndex + 1}`}
              aria-label={`Remove Page ${pageIndex + 1}`}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Individual Isolated A4 Paper Card */}
      <div
        className="diu-page-slot"
        data-page-number={pageIndex + 1}
        style={{
          position: "relative",
          width: `${Math.round(A4_WIDTH_PX * paperScale)}px`,
          height: `${Math.ceil(sheetHeight * paperScale)}px`,
        }}
      >
        <div
          ref={sheetRef}
          contentEditable
          suppressContentEditableWarning
          onFocus={() => onFocusPage(pageIndex)}
          onInput={(e) => {
            onFocusPage(pageIndex);
            onInputPage(pageIndex, e.currentTarget.innerHTML);
            setSheetHeight(Math.max(A4_HEIGHT_PX, e.currentTarget.scrollHeight || A4_HEIGHT_PX));
          }}
          onKeyUp={() => onSaveSelection(pageIndex)}
          onMouseUp={() => onSaveSelection(pageIndex)}
          onClick={(e) => {
            onFocusPage(pageIndex);
            const target = e.target as HTMLElement | null;
            if (target && target.tagName === "IMG") {
              onSelectImg(target as HTMLImageElement, pageIndex);
            } else {
              onSelectImg(null, pageIndex);
            }
          }}
          className="diu-docx-paper"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: `${A4_WIDTH_PX}px`,
            minHeight: `${A4_HEIGHT_PX}px`,
            padding: `${margins.top}px ${margins.right}px ${margins.bottom}px ${margins.left}px`,
            boxSizing: "border-box",
            background: "#ffffff",
            borderRadius: "4px",
            boxShadow: isActive
              ? "0 20px 46px -16px rgba(0, 0, 0, 0.38), 0 0 0 2px var(--pri)"
              : "0 18px 42px -18px rgba(0, 0, 0, 0.30), 0 0 0 1px rgba(17, 17, 16, 0.12)",
            fontFamily: `"${defaultFontFamily.replace(/"/g, "")}", Calibri, "Segoe UI", Arial, "Noto Sans Bengali", sans-serif`,
            fontSize: `${defaultFontSizePt}pt`,
            transform: `scale(${paperScale})`,
            transformOrigin: "top left",
          }}
        />

        {/* Visual Inner Margin Guide Frame inside THIS individual page */}
        {showGuides && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: `${A4_WIDTH_PX}px`,
              height: `${sheetHeight}px`,
              transform: `scale(${paperScale})`,
              transformOrigin: "top left",
              pointerEvents: "none",
              zIndex: 5,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: `${margins.top}px`,
                bottom: `${margins.bottom}px`,
                left: `${margins.left}px`,
                right: `${margins.right}px`,
                border: "1px dashed rgba(17, 17, 16, 0.16)",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function DocxEditorPanel({
  docId,
  fileName,
  html,
  margins,
  originalMargins,
  defaultFontFamily = "Calibri",
  defaultFontSizePt = 11,
  isDirty = false,
  isSyncing = false,
  onChangeHtml,
  onChangeMargins,
  onRename,
  onSyncAndPreview,
  onDownloadDocx,
}: DocxEditorPanelProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pagesHtmlRef = useRef<string[]>([]);
  const savedRangeRef = useRef<{ pageIdx: number; range: Range } | null>(null);

  const [pages, setPages] = useState<string[]>([html || "<p><br /></p>"]);
  const [syncVersion, setSyncVersion] = useState(1);
  const [activePageIdx, setActivePageIdx] = useState(0);

  const [showMargins, setShowMargins] = useState(false);
  const [showTableMenu, setShowTableMenu] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [selectedFont, setSelectedFont] = useState(defaultFontFamily);
  const [selectedSizePt, setSelectedSizePt] = useState(Math.round(defaultFontSizePt));
  const [selectedImg, setSelectedImg] = useState<{ el: HTMLImageElement; pageIdx: number } | null>(
    null,
  );
  const [paperScale, setPaperScale] = useState(0.72);
  const [zoomMode, setZoomMode] = useState<"fit" | "100">("fit");
  const [showGuides, setShowGuides] = useState(true);

  const renderDefaults = { defaultFontFamily, defaultFontSizePt };

  // Split document into individual separated A4 sheets whenever switching docs
  useEffect(() => {
    const split = splitHtmlIntoPages(html || "<p><br /></p>", margins, {
      defaultFontFamily,
      defaultFontSizePt,
    });
    pagesHtmlRef.current = split;
    setPages(split);
    setActivePageIdx(0);
    setSelectedImg(null);
    setSelectedFont(defaultFontFamily);
    setSelectedSizePt(Math.round(defaultFontSizePt));
    setSyncVersion((v) => v + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  useEffect(() => {
    const updateScale = () => {
      const frameW = Math.max(200, (frameRef.current?.clientWidth || 0) - 28);
      if (frameW > 0) {
        setPaperScale(zoomMode === "100" ? 1 : Math.min(1, Math.max(0.32, frameW / A4_WIDTH_PX)));
      }
    };
    updateScale();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && frameRef.current) {
      ro = new ResizeObserver(updateScale);
      ro.observe(frameRef.current);
    }
    window.addEventListener("resize", updateScale);
    return () => {
      window.removeEventListener("resize", updateScale);
      ro?.disconnect();
    };
  }, [zoomMode, docId]);

  const flushCombinedHtml = (list: string[]) => {
    pagesHtmlRef.current = list;
    onChangeHtml(list.join('<hr data-page-break="true" />'));
  };

  const handlePageInput = (idx: number, nextHtml: string) => {
    const next = [...pagesHtmlRef.current];
    next[idx] = nextHtml;
    flushCombinedHtml(next);
  };

  const handleReflowPages = (targetMargins: DocPageMargins = margins) => {
    const liveHtml = pageRefs.current
      .slice(0, pagesHtmlRef.current.length)
      .map((el, i) => (el ? el.innerHTML : pagesHtmlRef.current[i] || ""))
      .join('<hr data-page-break="true" />');
    const split = splitHtmlIntoPages(liveHtml || "<p><br /></p>", targetMargins, renderDefaults);
    pagesHtmlRef.current = split;
    setPages(split);
    setActivePageIdx((prev) => Math.min(prev, split.length - 1));
    setSelectedImg(null);
    setSyncVersion((v) => v + 1);
    onChangeHtml(split.join('<hr data-page-break="true" />'));
  };

  const handleMarginsUpdate = (nextMargins: DocPageMargins) => {
    onChangeMargins(nextMargins);
    handleReflowPages(nextMargins);
  };

  const handleAddPageAfter = (idx: number) => {
    const liveList = pagesHtmlRef.current.map(
      (p, i) => pageRefs.current[i]?.innerHTML ?? p,
    );
    liveList.splice(idx + 1, 0, "<p><br /></p>");
    pagesHtmlRef.current = liveList;
    setPages(liveList);
    setActivePageIdx(idx + 1);
    setSyncVersion((v) => v + 1);
    flushCombinedHtml(liveList);
  };

  const handleDeletePage = (idx: number) => {
    if (pagesHtmlRef.current.length <= 1) return;
    const liveList = pagesHtmlRef.current.map(
      (p, i) => pageRefs.current[i]?.innerHTML ?? p,
    );
    liveList.splice(idx, 1);
    pagesHtmlRef.current = liveList;
    setPages(liveList);
    setActivePageIdx(Math.max(0, idx - 1));
    setSelectedImg(null);
    setSyncVersion((v) => v + 1);
    flushCombinedHtml(liveList);
  };

  const getActiveSheetEl = () => pageRefs.current[activePageIdx] || pageRefs.current[0] || null;

  const saveSelectionForPage = (pageIdx: number) => {
    const el = pageRefs.current[pageIdx];
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && el?.contains(sel.anchorNode)) {
      savedRangeRef.current = { pageIdx, range: sel.getRangeAt(0).cloneRange() };
    }
  };

  const restoreSelection = () => {
    const targetIdx = savedRangeRef.current?.pageIdx ?? activePageIdx;
    const el = pageRefs.current[targetIdx] || getActiveSheetEl();
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current && savedRangeRef.current.pageIdx === targetIdx) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current.range);
    }
  };

  const syncActivePageHtml = () => {
    const idx = savedRangeRef.current?.pageIdx ?? activePageIdx;
    const el = pageRefs.current[idx];
    if (el) handlePageInput(idx, el.innerHTML);
  };

  const runCmd = (command: string, value?: string) => {
    const el = getActiveSheetEl();
    el?.focus();
    document.execCommand(command, false, value);
    syncActivePageHtml();
  };

  const applyInlineStyleToSelection = (cssProp: keyof CSSStyleDeclaration, value: string) => {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (range.collapsed) return;

    const span = document.createElement("span");
    (span.style as unknown as Record<string, string>)[cssProp as string] = value;

    try {
      const contents = range.extractContents();
      span.appendChild(contents);
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      savedRangeRef.current = {
        pageIdx: savedRangeRef.current?.pageIdx ?? activePageIdx,
        range: nextRange.cloneRange(),
      };
    } catch {
      document.execCommand("styleWithCSS", false, "true");
    }
    syncActivePageHtml();
  };

  const applyFontFamily = (font: string) => {
    setSelectedFont(font);
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.getRangeAt(0).collapsed) {
      applyInlineStyleToSelection("fontFamily", `"${font}", sans-serif`);
    } else {
      runCmd("fontName", font);
    }
  };

  const applyFontSizePt = (pt: number) => {
    setSelectedSizePt(pt);
    applyInlineStyleToSelection("fontSize", `${pt}pt`);
  };

  const applyHighlight = (hex: string) => {
    getActiveSheetEl()?.focus();
    document.execCommand("hiliteColor", false, hex);
    syncActivePageHtml();
  };

  const insertHtmlAtCursor = (snippet: string) => {
    restoreSelection();
    document.execCommand("insertHTML", false, snippet);
    syncActivePageHtml();
  };

  const handleInsertTable = () => {
    const r = Math.max(1, Math.min(12, tableRows));
    const c = Math.max(1, Math.min(8, tableCols));
    let htmlStr =
      '<table style="width:100%;border-collapse:collapse;margin:10px 0 14px"><tbody>';
    for (let i = 0; i < r; i++) {
      htmlStr += "<tr>";
      for (let j = 0; j < c; j++) {
        const bg = i === 0 ? "background-color:#f1f5f9;font-weight:700;" : "";
        htmlStr += `<td style="border:1px solid #475569;padding:6px 9px;${bg}"><p style="margin:0">${i === 0 ? `Header ${j + 1}` : "&nbsp;"}</p></td>`;
      }
      htmlStr += "</tr>";
    }
    htmlStr += "</tbody></table><p><br /></p>";
    insertHtmlAtCursor(htmlStr);
    setShowTableMenu(false);
  };

  const handleInsertImageFile = async (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (!dataUrl) return;
      insertHtmlAtCursor(
        `<img src="${dataUrl}" alt="${file.name.replace(/"/g, "")}" style="max-width:100%;width:380px;height:auto;display:inline-block;margin:6px 0" />`,
      );
    };
    reader.readAsDataURL(file);
  };

  const findActiveTableCell = (): HTMLTableCellElement | null => {
    const activeEl = getActiveSheetEl();
    const sel = window.getSelection();
    if (!sel || !sel.anchorNode || !activeEl) return null;
    let node: Node | null = sel.anchorNode;
    while (node && node !== activeEl) {
      if (node.nodeName === "TD" || node.nodeName === "TH") {
        return node as HTMLTableCellElement;
      }
      node = node.parentNode;
    }
    return null;
  };

  const addTableRow = () => {
    const cell = findActiveTableCell();
    if (!cell) return;
    const row = cell.parentElement as HTMLTableRowElement | null;
    const tbody = row?.parentElement;
    if (!row || !tbody) return;
    const newRow = row.cloneNode(true) as HTMLTableRowElement;
    Array.from(newRow.cells).forEach((td) => {
      td.style.backgroundColor = "";
      td.style.fontWeight = "normal";
      td.innerHTML = '<p style="margin:0">&nbsp;</p>';
    });
    tbody.insertBefore(newRow, row.nextSibling);
    syncActivePageHtml();
  };

  const addTableColumn = () => {
    const cell = findActiveTableCell();
    if (!cell) return;
    const row = cell.parentElement as HTMLTableRowElement | null;
    const table = row?.closest("table");
    if (!row || !table) return;
    const idx = cell.cellIndex;
    Array.from(table.rows).forEach((tr) => {
      const td = document.createElement("td");
      td.style.cssText = "border:1px solid #475569;padding:6px 9px";
      td.innerHTML = '<p style="margin:0">&nbsp;</p>';
      const refCell = tr.cells[idx + 1] || null;
      tr.insertBefore(td, refCell);
    });
    syncActivePageHtml();
  };

  const keepFocus = (e: React.MouseEvent) => e.preventDefault();
  const fontOptions = Array.from(new Set([defaultFontFamily, ...FONT_FAMILIES]));

  return (
    <div className="cp-de-root">
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleInsertImageFile(f);
          e.target.value = "";
        }}
      />

      {/* File Bar & Actions — matching .nv-tb / .cp-h */}
      <div className="cp-de-top">
        <div className="cp-de-title-wrap">
          <div className="cp-de-title-icon">
            <span className="font-mono text-[10px] font-extrabold tracking-wider">DOC</span>
          </div>
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={fileName}
              onChange={(e) => onRename(e.target.value)}
              aria-label="Document file name"
              className="cp-de-title w-full bg-transparent border-0 outline-none focus:underline"
            />
            <div className="cp-de-meta">
              <span>{pages.length} {pages.length === 1 ? "Page" : "Pages"} · A4</span>
              <span>·</span>
              <span>{defaultFontFamily} {defaultFontSizePt}pt</span>
              <span>·</span>
              <span>{isDirty ? "Unsaved edits" : "PDF in sync"}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="cp-de-pg" title="Active sheet / Total A4 sheets">
            P.{activePageIdx + 1} / {pages.length}
          </span>

          <button
            type="button"
            onClick={onDownloadDocx}
            className="cp-de-act"
            title="Download edited Word (.docx)"
          >
            <Download className="w-3.5 h-3.5" />
            Save .docx
          </button>

          <button
            type="button"
            onClick={onSyncAndPreview}
            disabled={isSyncing}
            className="cp-de-act p"
            title="Sync edits to A4 PDF preview & merge"
          >
            {isSyncing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isDirty ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            {isSyncing ? "Updating PDF..." : "Apply & Preview"}
          </button>
        </div>
      </div>

      {/* Formatting Toolbar — matching .nv-tb / .nv-zg / .nv-ib */}
      <div className="cp-de-tb">
        <div className="cp-de-grp">
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("undo")} className="cp-de-ib" title="Undo">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("redo")} className="cp-de-ib" title="Redo">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <select
          value={selectedFont}
          onMouseDown={() => saveSelectionForPage(activePageIdx)}
          onChange={(e) => applyFontFamily(e.target.value)}
          aria-label="Font family"
          className="cp-de-sel max-w-[132px]"
        >
          {fontOptions.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>

        <select
          value={selectedSizePt}
          onMouseDown={() => saveSelectionForPage(activePageIdx)}
          onChange={(e) => applyFontSizePt(Number(e.target.value))}
          aria-label="Font size"
          className="cp-de-sel"
        >
          {Array.from(new Set([...FONT_SIZES_PT, Math.round(defaultFontSizePt)]))
            .sort((a, b) => a - b)
            .map((pt) => (
              <option key={pt} value={pt}>
                {pt} pt
              </option>
            ))}
        </select>

        <select
          defaultValue="P"
          onMouseDown={() => saveSelectionForPage(activePageIdx)}
          onChange={(e) => {
            restoreSelection();
            runCmd("formatBlock", e.target.value);
            e.target.value = "P";
          }}
          aria-label="Text style"
          className="cp-de-sel"
        >
          <option value="P">Normal</option>
          <option value="H1">Heading 1</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>

        <div className="cp-de-grp">
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("bold")} className="cp-de-ib" title="Bold">
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("italic")} className="cp-de-ib" title="Italic">
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("underline")} className="cp-de-ib" title="Underline">
            <UnderlineIcon className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("strikeThrough")} className="cp-de-ib" title="Strikethrough">
            <Strikethrough className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("removeFormat")} className="cp-de-ib" title="Clear formatting">
            <Eraser className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="cp-de-grp">
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("justifyLeft")} className="cp-de-ib" title="Align left">
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("justifyCenter")} className="cp-de-ib" title="Align center">
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("justifyRight")} className="cp-de-ib" title="Align right">
            <AlignRight className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("justifyFull")} className="cp-de-ib" title="Justify">
            <AlignJustify className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="cp-de-grp">
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("insertUnorderedList")} className="cp-de-ib" title="Bullet list">
            <List className="w-3.5 h-3.5" />
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={() => runCmd("insertOrderedList")} className="cp-de-ib" title="Numbered list">
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="cp-de-grp px-1.5" title="Text color">
          <Palette className="w-3.5 h-3.5 text-[var(--mut)] mr-0.5" />
          {TEXT_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              onMouseDown={keepFocus}
              onClick={() => runCmd("foreColor", c.hex)}
              className="w-4 h-4 rounded-full border border-[var(--bd)] cursor-pointer hover:scale-110 transition-transform mx-0.5"
              style={{ backgroundColor: c.hex }}
              title={`Color: ${c.label}`}
            />
          ))}
        </div>

        <div className="cp-de-grp px-1.5" title="Highlight color">
          <Highlighter className="w-3.5 h-3.5 text-[var(--mut)] mr-0.5" />
          {HIGHLIGHT_COLORS.map((h) => (
            <button
              key={h.label}
              type="button"
              onMouseDown={keepFocus}
              onClick={() => applyHighlight(h.hex)}
              className="w-4 h-4 rounded border border-[var(--bd)] cursor-pointer hover:scale-110 transition-transform flex items-center justify-center text-[9px] font-bold mx-0.5"
              style={{ backgroundColor: h.hex === "transparent" ? "var(--card)" : h.hex }}
              title={`Highlight: ${h.label}`}
            >
              {h.hex === "transparent" ? "×" : ""}
            </button>
          ))}
        </div>

        <div className="cp-de-grp">
          <button
            type="button"
            onMouseDown={() => saveSelectionForPage(activePageIdx)}
            onClick={() => {
              setShowTableMenu((v) => !v);
              setShowMargins(false);
            }}
            aria-pressed={showTableMenu}
            className="cp-de-ib gap-1"
            title="Insert table"
          >
            <Table2 className="w-3.5 h-3.5" />
            Table
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={addTableRow} className="cp-de-ib" title="Add row">
            +Row
          </button>
          <button type="button" onMouseDown={keepFocus} onClick={addTableColumn} className="cp-de-ib" title="Add col">
            +Col
          </button>
          <button
            type="button"
            onMouseDown={() => saveSelectionForPage(activePageIdx)}
            onClick={() => imgInputRef.current?.click()}
            className="cp-de-ib gap-1"
            title="Insert image"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            Img
          </button>
        </div>

        <div className="cp-de-grp">
          <button
            type="button"
            onClick={() => handleAddPageAfter(activePageIdx)}
            className="cp-de-ib gap-1"
            title="Add new separate A4 page after active sheet"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Page
          </button>
          <button
            type="button"
            onClick={() => handleReflowPages(margins)}
            className="cp-de-ib gap-1"
            title="Auto split/reflow content cleanly across separate A4 sheets"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reflow
          </button>
        </div>

        <div className="cp-de-grp ml-auto">
          <button
            type="button"
            aria-pressed={showGuides}
            onClick={() => setShowGuides((g) => !g)}
            className="cp-de-ib"
            title="Toggle dashed margin box inside each page"
          >
            Guides
          </button>
          <button
            type="button"
            aria-pressed={showMargins}
            onClick={() => {
              setShowMargins((v) => !v);
              setShowTableMenu(false);
            }}
            className="cp-de-ib gap-1"
            title="Configure page margins"
          >
            <Ruler className="w-3.5 h-3.5" />
            {pxToInches(margins.left)}&quot;
          </button>
          <button
            type="button"
            aria-pressed={zoomMode === "100"}
            onClick={() => setZoomMode((z) => (z === "fit" ? "100" : "fit"))}
            className="cp-de-ib font-mono"
            title="Toggle Fit width vs 100% A4 scale"
          >
            {zoomMode === "fit" ? `${Math.round(paperScale * 100)}%` : "100%"}
          </button>
        </div>
      </div>

      {/* Table Insert Popover */}
      {showTableMenu && (
        <div className="cp-de-margin-bar">
          <span className="font-bold text-[var(--fg)]">Insert Table:</span>
          <label className="flex items-center gap-1.5 text-[var(--mut)] font-semibold">
            Rows
            <input
              type="number"
              min={1}
              max={12}
              value={tableRows}
              onChange={(e) => setTableRows(Number(e.target.value) || 1)}
              className="cp-de-margin-inp"
            />
          </label>
          <label className="flex items-center gap-1.5 text-[var(--mut)] font-semibold">
            Cols
            <input
              type="number"
              min={1}
              max={8}
              value={tableCols}
              onChange={(e) => setTableCols(Number(e.target.value) || 1)}
              className="cp-de-margin-inp"
            />
          </label>
          <button type="button" onClick={handleInsertTable} className="cp-de-act p">
            Insert
          </button>
        </div>
      )}

      {/* Page Margins Panel */}
      {showMargins && (
        <div className="cp-de-margin-bar justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-[var(--fg)]">Margins (px · 96px = 1&quot;):</span>
            {originalMargins && (
              <button
                type="button"
                onClick={() => handleMarginsUpdate(originalMargins)}
                className="cp-de-act"
                style={{ height: "28px", fontSize: "11.5px" }}
              >
                Original (.docx)
              </button>
            )}
            <button
              type="button"
              onClick={() => handleMarginsUpdate({ top: 96, right: 96, bottom: 96, left: 96 })}
              className="cp-de-act"
              style={{ height: "28px", fontSize: "11.5px" }}
            >
              1&quot;
            </button>
            <button
              type="button"
              onClick={() => handleMarginsUpdate({ top: 48, right: 48, bottom: 48, left: 48 })}
              className="cp-de-act"
              style={{ height: "28px", fontSize: "11.5px" }}
            >
              0.5&quot;
            </button>
            <button
              type="button"
              onClick={() => handleMarginsUpdate(DEFAULT_DOC_MARGINS)}
              className="cp-de-act"
              style={{ height: "28px", fontSize: "11.5px" }}
            >
              0.75&quot;
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {(["top", "right", "bottom", "left"] as const).map((side) => (
              <label key={side} className="flex items-center gap-1 capitalize font-semibold text-[var(--mut)]">
                <span>{side[0].toUpperCase()}</span>
                <input
                  type="number"
                  min={16}
                  max={200}
                  value={margins[side]}
                  onChange={(e) =>
                    handleMarginsUpdate({
                      ...margins,
                      [side]: Math.min(200, Math.max(16, Number(e.target.value) || 20)),
                    })
                  }
                  className="cp-de-margin-inp"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Selected Image Alignment & Resize Bar */}
      {selectedImg && (
        <div className="cp-de-margin-bar justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-[var(--fg)] mr-1">Image:</span>
            {[
              { label: "Left", css: { display: "block", float: "none", margin: "6px auto 6px 0" }, align: "left" },
              { label: "Center", css: { display: "block", float: "none", margin: "8px auto" }, align: "center" },
              { label: "Right", css: { display: "block", float: "none", margin: "6px 0 6px auto" }, align: "right" },
              { label: "Float L", css: { display: "block", float: "left", margin: "4px 14px 8px 0" }, align: "left" },
              { label: "Float R", css: { display: "block", float: "right", margin: "4px 0 8px 14px" }, align: "right" },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  selectedImg.el.setAttribute("data-align", opt.align);
                  selectedImg.el.style.display = opt.css.display;
                  selectedImg.el.style.float = opt.css.float;
                  selectedImg.el.style.margin = opt.css.margin;
                  const sheetEl = pageRefs.current[selectedImg.pageIdx];
                  if (sheetEl) handlePageInput(selectedImg.pageIdx, sheetEl.innerHTML);
                }}
                className="cp-de-act"
                style={{ height: "28px", padding: "0 9px", fontSize: "11.5px" }}
              >
                {opt.label}
              </button>
            ))}
            <span className="w-px h-4 bg-[var(--bd)] mx-1" />
            {["25%", "50%", "75%", "100%"].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  selectedImg.el.style.width = w;
                  selectedImg.el.style.height = "auto";
                  const sheetEl = pageRefs.current[selectedImg.pageIdx];
                  if (sheetEl) handlePageInput(selectedImg.pageIdx, sheetEl.innerHTML);
                }}
                className="cp-de-act font-mono"
                style={{ height: "28px", padding: "0 8px", fontSize: "11.5px" }}
              >
                {w}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const targetPage = selectedImg.pageIdx;
              selectedImg.el.remove();
              setSelectedImg(null);
              const sheetEl = pageRefs.current[targetPage];
              if (sheetEl) handlePageInput(targetPage, sheetEl.innerHTML);
            }}
            className="cp-de-act"
            style={{ height: "28px", fontSize: "11.5px", color: "#ef4444" }}
          >
            Remove
          </button>
        </div>
      )}

      {/* Individual Separated A4 Pages Stack — matching .nv-st */}
      <div
        ref={frameRef}
        className={`cp-de-stage ${zoomMode === "100" ? "overflow-x-auto" : "overflow-x-hidden"}`}
      >
        {pages.map((pageHtml, idx) => (
          <EditableA4Sheet
            key={`${docId}-${syncVersion}-${idx}`}
            pageIndex={idx}
            totalPages={pages.length}
            initialHtml={pageHtml}
            syncVersion={syncVersion}
            margins={margins}
            defaultFontFamily={defaultFontFamily}
            defaultFontSizePt={defaultFontSizePt}
            paperScale={paperScale}
            showGuides={showGuides}
            isActive={activePageIdx === idx}
            canDelete={pages.length > 1}
            registerEl={(i, el) => {
              pageRefs.current[i] = el;
            }}
            onFocusPage={(i) => setActivePageIdx(i)}
            onInputPage={handlePageInput}
            onSaveSelection={saveSelectionForPage}
            onSelectImg={(img, pIdx) => setSelectedImg(img ? { el: img, pageIdx: pIdx } : null)}
            onAddPageAfter={handleAddPageAfter}
            onDeletePage={handleDeletePage}
            onReflow={() => handleReflowPages(margins)}
          />
        ))}
      </div>
    </div>
  );
}
