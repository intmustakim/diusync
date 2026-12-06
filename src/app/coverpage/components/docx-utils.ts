import JSZip from "jszip";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
} from "docx";

export interface DocPageMargins {
  top: number; // px at 96 DPI (96px = 1 inch)
  right: number;
  bottom: number;
  left: number;
}

export interface ParsedDocxResult {
  html: string;
  margins: DocPageMargins;
  pageWidthPx: number;
  pageHeightPx: number;
  defaultFontFamily: string;
  defaultFontSizePt: number;
}

export const DEFAULT_DOC_MARGINS: DocPageMargins = {
  top: 72, // 0.75 in
  right: 72,
  bottom: 72,
  left: 72,
};

export const A4_WIDTH_PX = 794;
export const A4_HEIGHT_PX = 1123;

const WORD_HIGHLIGHT_HEX: Record<string, string> = {
  yellow: "#fef08a",
  green: "#bbf7d0",
  cyan: "#a5f3fc",
  magenta: "#f5d0fe",
  blue: "#bfdbfe",
  red: "#fecaca",
  darkblue: "#1e3a8a",
  darkcyan: "#155e75",
  darkgreen: "#166534",
  darkmagenta: "#701a75",
  darkred: "#991b1b",
  darkyellow: "#854d0e",
  darkgray: "#4b5563",
  lightgray: "#e5e7eb",
  black: "#000000",
  white: "#ffffff",
};

const HEX_TO_HIGHLIGHT_NAME: Record<string, string> = {
  FEF08A: "yellow",
  FFFF00: "yellow",
  BBF7D0: "green",
  "00FF00": "green",
  A5F3FC: "cyan",
  "00FFFF": "cyan",
  BAE6FD: "cyan",
  F5D0FE: "magenta",
  FBCFE8: "magenta",
  FF00FF: "magenta",
  BFDBFE: "blue",
  FECACA: "red",
  E5E7EB: "lightGray",
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function twipsToPx(twipsStr: string | null | undefined, fallback = 0): number {
  const n = Number(twipsStr);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n / 15));
}

function directChildrenByLocal(el: Element, localName: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < el.children.length; i++) {
    const c = el.children[i];
    if (c.localName === localName) out.push(c);
  }
  return out;
}

function firstDirectChild(el: Element, localName: string): Element | null {
  for (let i = 0; i < el.children.length; i++) {
    const c = el.children[i];
    if (c.localName === localName) return c;
  }
  return null;
}

function findDescendant(el: Element, localName: string): Element | null {
  for (let i = 0; i < el.children.length; i++) {
    const c = el.children[i];
    if (c.localName === localName) return c;
    const nested = findDescendant(c, localName);
    if (nested) return nested;
  }
  return null;
}

function findAllDescendants(el: Element, localName: string): Element[] {
  const out: Element[] = [];
  const walk = (node: Element) => {
    for (let i = 0; i < node.children.length; i++) {
      const c = node.children[i];
      if (c.localName === localName) out.push(c);
      walk(c);
    }
  };
  walk(el);
  return out;
}

function getWAttr(el: Element | null, attrLocal: string): string | null {
  if (!el) return null;
  for (let i = 0; i < el.attributes.length; i++) {
    const a = el.attributes[i];
    if (a.localName === attrLocal) return a.value;
  }
  return null;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function mimeFromPath(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".bmp")) return "image/bmp";
  return "image/png";
}

interface ParsedTheme {
  majorFont?: string;
  minorFont?: string;
  colors: Record<string, string>;
}

function parseThemeXml(themeXmlText: string | null): ParsedTheme {
  const theme: ParsedTheme = { colors: {} };
  if (!themeXmlText) return theme;
  const xml = new DOMParser().parseFromString(themeXmlText, "application/xml");
  const root = xml.documentElement;

  const fontScheme = findDescendant(root, "fontScheme");
  if (fontScheme) {
    const major = firstDirectChild(fontScheme, "majorFont");
    const minor = firstDirectChild(fontScheme, "minorFont");
    const majorLatin = major ? firstDirectChild(major, "latin") : null;
    const minorLatin = minor ? firstDirectChild(minor, "latin") : null;
    theme.majorFont = majorLatin?.getAttribute("typeface") || undefined;
    theme.minorFont = minorLatin?.getAttribute("typeface") || undefined;
  }

  const clrScheme = findDescendant(root, "clrScheme");
  if (clrScheme) {
    for (let i = 0; i < clrScheme.children.length; i++) {
      const slot = clrScheme.children[i];
      const slotName = slot.localName;
      const srgb = firstDirectChild(slot, "srgbClr");
      const sysClr = firstDirectChild(slot, "sysClr");
      const val = srgb?.getAttribute("val") || sysClr?.getAttribute("lastClr");
      if (val && /^[0-9a-f]{6}$/i.test(val)) {
        theme.colors[slotName] = `#${val}`;
        if (slotName === "dk1") theme.colors.text1 = `#${val}`;
        if (slotName === "lt1") theme.colors.background1 = `#${val}`;
        if (slotName === "dk2") theme.colors.text2 = `#${val}`;
        if (slotName === "lt2") theme.colors.background2 = `#${val}`;
      }
    }
  }
  return theme;
}

interface ParsedStyleDef {
  id: string;
  type: string;
  basedOn?: string;
  pPr?: Element;
  rPr?: Element;
  tblPr?: Element;
  firstRowPPr?: Element;
  firstRowRPr?: Element;
  firstRowTcPr?: Element;
  band1TcPr?: Element;
}

function buildStyleMap(stylesXmlText: string | null): {
  defaultRPr: Element | null;
  defaultPPr: Element | null;
  defaultParagraphStyleId: string | null;
  defaultTableStyleId: string | null;
  styles: Map<string, ParsedStyleDef>;
} {
  const styles = new Map<string, ParsedStyleDef>();
  if (!stylesXmlText) {
    return {
      defaultRPr: null,
      defaultPPr: null,
      defaultParagraphStyleId: null,
      defaultTableStyleId: null,
      styles,
    };
  }

  const xml = new DOMParser().parseFromString(stylesXmlText, "application/xml");
  const root = xml.documentElement;
  const docDefaults = firstDirectChild(root, "docDefaults");
  const defaultRPrWrap = docDefaults ? firstDirectChild(docDefaults, "rPrDefault") : null;
  const defaultPPrWrap = docDefaults ? firstDirectChild(docDefaults, "pPrDefault") : null;
  const defaultRPr = defaultRPrWrap ? firstDirectChild(defaultRPrWrap, "rPr") : null;
  const defaultPPr = defaultPPrWrap ? firstDirectChild(defaultPPrWrap, "pPr") : null;

  let defaultParagraphStyleId: string | null = null;
  let defaultTableStyleId: string | null = null;

  for (const st of directChildrenByLocal(root, "style")) {
    const id = getWAttr(st, "styleId");
    if (!id) continue;
    const type = getWAttr(st, "type") || "paragraph";
    const isDefault = getWAttr(st, "default") === "1";
    if (type === "paragraph" && isDefault) defaultParagraphStyleId = id;
    if (type === "table" && isDefault) defaultTableStyleId = id;

    const basedOnEl = firstDirectChild(st, "basedOn");
    let firstRowPPr: Element | undefined;
    let firstRowRPr: Element | undefined;
    let firstRowTcPr: Element | undefined;
    let band1TcPr: Element | undefined;

    for (const tsp of directChildrenByLocal(st, "tblStylePr")) {
      const tblType = getWAttr(tsp, "type");
      if (tblType === "firstRow") {
        firstRowPPr = firstDirectChild(tsp, "pPr") || undefined;
        firstRowRPr = firstDirectChild(tsp, "rPr") || undefined;
        firstRowTcPr = firstDirectChild(tsp, "tcPr") || undefined;
      } else if (tblType === "band1Horz") {
        band1TcPr = firstDirectChild(tsp, "tcPr") || undefined;
      }
    }

    styles.set(id, {
      id,
      type,
      basedOn: getWAttr(basedOnEl, "val") || undefined,
      pPr: firstDirectChild(st, "pPr") || undefined,
      rPr: firstDirectChild(st, "rPr") || undefined,
      tblPr: firstDirectChild(st, "tblPr") || undefined,
      firstRowPPr,
      firstRowRPr,
      firstRowTcPr,
      band1TcPr,
    });
  }

  return { defaultRPr, defaultPPr, defaultParagraphStyleId, defaultTableStyleId, styles };
}

function applyThemeTintShade(hex: string, tintHex: string | null, shadeHex: string | null): string {
  const clean = hex.replace(/^#/, "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return hex;
  let r = parseInt(clean.slice(0, 2), 16);
  let g = parseInt(clean.slice(2, 4), 16);
  let b = parseInt(clean.slice(4, 6), 16);

  if (tintHex && /^[0-9a-f]{2}$/i.test(tintHex)) {
    const t = parseInt(tintHex, 16) / 255;
    r = Math.round(r * t + 255 * (1 - t));
    g = Math.round(g * t + 255 * (1 - t));
    b = Math.round(b * t + 255 * (1 - t));
  }
  if (shadeHex && /^[0-9a-f]{2}$/i.test(shadeHex)) {
    const s = parseInt(shadeHex, 16) / 255;
    r = Math.round(r * s);
    g = Math.round(g * s);
    b = Math.round(b * s);
  }
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function resolveColorAttr(
  el: Element | null,
  valAttr: string,
  themeAttr: string,
  theme: ParsedTheme,
): string | null {
  if (!el) return null;
  const val = getWAttr(el, valAttr);
  const themeKey = getWAttr(el, themeAttr);
  const tintAttr = themeAttr === "themeFill" ? "themeFillTint" : "themeTint";
  const shadeAttr = themeAttr === "themeFill" ? "themeFillShade" : "themeShade";
  const tintHex = getWAttr(el, tintAttr);
  const shadeHex = getWAttr(el, shadeAttr);

  if (val && val.toLowerCase() !== "auto" && /^[0-9a-f]{6}$/i.test(val)) {
    const rawHex = `#${val}`;
    // If val equals un-tinted theme slot and explicit tint/shade is present, apply blending
    if (
      themeKey &&
      theme.colors[themeKey] &&
      (tintHex || shadeHex) &&
      rawHex.toLowerCase() === theme.colors[themeKey].toLowerCase()
    ) {
      return applyThemeTintShade(theme.colors[themeKey], tintHex, shadeHex);
    }
    return rawHex;
  }
  if (themeKey && theme.colors[themeKey]) {
    return applyThemeTintShade(theme.colors[themeKey], tintHex, shadeHex);
  }
  return null;
}

function parseBorderCss(borderEl: Element | null, theme: ParsedTheme): string | null {
  if (!borderEl) return null;
  const val = getWAttr(borderEl, "val");
  if (!val || val === "none" || val === "nil") return "none";
  const szEighths = Number(getWAttr(borderEl, "sz") || "4");
  const px = Math.max(1, Math.round((szEighths / 8) * 1.33));
  const color = resolveColorAttr(borderEl, "color", "themeColor", theme) || "#1f2937";
  const style =
    val === "dashed" || val === "dashSmallGap"
      ? "dashed"
      : val === "dotted"
        ? "dotted"
        : val === "double"
          ? "double"
          : "solid";
  return `${px}px ${style} ${color}`;
}

interface ExtractedRunStyles {
  fontFamily?: string;
  fontSizePt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  color?: string;
  highlight?: string;
  shadingBg?: string;
  vertAlign?: "superscript" | "subscript";
}

function readRPr(rPr: Element | null | undefined, out: ExtractedRunStyles, theme: ParsedTheme) {
  if (!rPr) return;

  const rFonts = firstDirectChild(rPr, "rFonts");
  if (rFonts) {
    let f =
      getWAttr(rFonts, "ascii") ||
      getWAttr(rFonts, "hAnsi") ||
      getWAttr(rFonts, "cs") ||
      getWAttr(rFonts, "eastAsia");
    if (!f) {
      const aTheme = getWAttr(rFonts, "asciiTheme") || getWAttr(rFonts, "hAnsiTheme");
      if (aTheme?.startsWith("major")) f = theme.majorFont || "Calibri Light";
      else if (aTheme?.startsWith("minor")) f = theme.minorFont || "Calibri";
    }
    if (f) out.fontFamily = f;
  }

  const sz = firstDirectChild(rPr, "sz") || firstDirectChild(rPr, "szCs");
  const szVal = getWAttr(sz, "val");
  if (szVal && Number.isFinite(Number(szVal))) {
    out.fontSizePt = Number(szVal) / 2;
  }

  const b = firstDirectChild(rPr, "b");
  if (b) {
    const v = getWAttr(b, "val");
    out.bold = v !== "0" && v !== "false";
  }

  const i = firstDirectChild(rPr, "i");
  if (i) {
    const v = getWAttr(i, "val");
    out.italic = v !== "0" && v !== "false";
  }

  const u = firstDirectChild(rPr, "u");
  if (u) {
    const v = getWAttr(u, "val");
    out.underline = v !== "none";
  }

  const strike = firstDirectChild(rPr, "strike") || firstDirectChild(rPr, "dstrike");
  if (strike) {
    const v = getWAttr(strike, "val");
    out.strike = v !== "0" && v !== "false";
  }

  const colorEl = firstDirectChild(rPr, "color");
  const resolvedColor = resolveColorAttr(colorEl, "val", "themeColor", theme);
  if (resolvedColor) out.color = resolvedColor;

  const hlEl = firstDirectChild(rPr, "highlight");
  const hlVal = getWAttr(hlEl, "val")?.toLowerCase();
  if (hlVal && hlVal !== "none") {
    out.highlight = WORD_HIGHLIGHT_HEX[hlVal] || `#${hlVal.replace(/^#/, "")}`;
  }

  const shdEl = firstDirectChild(rPr, "shd");
  const shdFill = resolveColorAttr(shdEl, "fill", "themeFill", theme);
  if (shdFill) out.shadingBg = shdFill;

  const vaEl = firstDirectChild(rPr, "vertAlign");
  const vaVal = getWAttr(vaEl, "val");
  if (vaVal === "superscript" || vaVal === "subscript") {
    out.vertAlign = vaVal;
  }
}

export async function parseDocxToHtml(arrayBuffer: ArrayBuffer): Promise<ParsedDocxResult> {
  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const docXmlText = await zip.file("word/document.xml")?.async("string");
    if (!docXmlText) throw new Error("Missing word/document.xml");

    const stylesXmlText = (await zip.file("word/styles.xml")?.async("string")) || null;
    const themeXmlText = (await zip.file("word/theme/theme1.xml")?.async("string")) || null;
    const relsXmlText = (await zip.file("word/_rels/document.xml.rels")?.async("string")) || null;
    const numberingXmlText = (await zip.file("word/numbering.xml")?.async("string")) || null;

    const theme = parseThemeXml(themeXmlText);

    // 1. Resolve images & hyperlinks from relationships
    const imageMap = new Map<string, string>();
    const linkMap = new Map<string, string>();

    if (relsXmlText) {
      const relsXml = new DOMParser().parseFromString(relsXmlText, "application/xml");
      const relEls = directChildrenByLocal(relsXml.documentElement, "Relationship");
      await Promise.all(
        relEls.map(async (rel) => {
          const id = rel.getAttribute("Id") || "";
          const target = rel.getAttribute("Target") || "";
          const type = rel.getAttribute("Type") || "";
          if (!id || !target) return;

          if (type.includes("/hyperlink")) {
            linkMap.set(id, target);
            return;
          }
          if (type.includes("/image")) {
            const cleanTarget = target.replace(/^\/+/, "").replace(/^\.\//, "");
            const normalizedPath = cleanTarget.startsWith("word/")
              ? cleanTarget
              : `word/${cleanTarget}`;
            const imgFile = zip.file(normalizedPath) || zip.file(cleanTarget);
            if (imgFile) {
              const bytes = await imgFile.async("uint8array");
              const mime = mimeFromPath(normalizedPath);
              imageMap.set(id, `data:${mime};base64,${bytesToBase64(bytes)}`);
            }
          }
        }),
      );
    }

    // 2. Numbering formats keyed by `${numId}:${ilvl}`
    const numFormatMap = new Map<string, "bullet" | "decimal">();
    if (numberingXmlText) {
      const numXml = new DOMParser().parseFromString(numberingXmlText, "application/xml");
      const abstractFormats = new Map<string, "bullet" | "decimal">();
      for (const abs of directChildrenByLocal(numXml.documentElement, "abstractNum")) {
        const absId = getWAttr(abs, "abstractNumId");
        if (!absId) continue;
        for (const lvl of directChildrenByLocal(abs, "lvl")) {
          const ilvl = getWAttr(lvl, "ilvl") || "0";
          const fmtEl = firstDirectChild(lvl, "numFmt");
          const fmt = getWAttr(fmtEl, "val") || "bullet";
          abstractFormats.set(`${absId}:${ilvl}`, fmt === "bullet" ? "bullet" : "decimal");
        }
      }
      for (const numEl of directChildrenByLocal(numXml.documentElement, "num")) {
        const numId = getWAttr(numEl, "numId");
        const absRef = firstDirectChild(numEl, "abstractNumId");
        const absId = getWAttr(absRef, "val");
        if (numId && absId) {
          for (let lvl = 0; lvl <= 8; lvl++) {
            const found = abstractFormats.get(`${absId}:${lvl}`);
            if (found) numFormatMap.set(`${numId}:${lvl}`, found);
          }
        }
      }
    }

    const { defaultRPr, defaultPPr, defaultParagraphStyleId, defaultTableStyleId, styles } =
      buildStyleMap(stylesXmlText);

    const resolveStyleChain = (styleId: string | null): ParsedStyleDef[] => {
      const chain: ParsedStyleDef[] = [];
      const visited = new Set<string>();
      let cur = styleId;
      while (cur && !visited.has(cur)) {
        visited.add(cur);
        const def = styles.get(cur);
        if (!def) break;
        chain.unshift(def);
        cur = def.basedOn || null;
      }
      return chain;
    };

    // Determine document root defaults (docDefaults -> Normal/default paragraph style)
    const rootDefaults: ExtractedRunStyles = {};
    readRPr(defaultRPr, rootDefaults, theme);
    for (const s of resolveStyleChain(defaultParagraphStyleId || "Normal")) {
      readRPr(s.rPr, rootDefaults, theme);
    }
    const defaultFontFamily = rootDefaults.fontFamily || "Calibri";
    const defaultFontSizePt = rootDefaults.fontSizePt || 11;

    const hyperlinkDefaults: ExtractedRunStyles = {};
    for (const s of resolveStyleChain("Hyperlink")) {
      readRPr(s.rPr, hyperlinkDefaults, theme);
    }

    const docXml = new DOMParser().parseFromString(docXmlText, "application/xml");
    const body = firstDirectChild(docXml.documentElement, "body");
    if (!body) throw new Error("Missing w:body");

    // 3. Extract exact page size & margins from w:sectPr
    const sectPr = firstDirectChild(body, "sectPr") || findDescendant(body, "sectPr");
    let pageWidthPx = A4_WIDTH_PX;
    let pageHeightPx = A4_HEIGHT_PX;
    const margins: DocPageMargins = { ...DEFAULT_DOC_MARGINS };

    if (sectPr) {
      const pgSz = firstDirectChild(sectPr, "pgSz");
      if (pgSz) {
        const w = twipsToPx(getWAttr(pgSz, "w"), A4_WIDTH_PX);
        const h = twipsToPx(getWAttr(pgSz, "h"), A4_HEIGHT_PX);
        if (w >= 400 && w <= 1400) pageWidthPx = w;
        if (h >= 500 && h <= 1800) pageHeightPx = h;
      }
      const pgMar = firstDirectChild(sectPr, "pgMar");
      if (pgMar) {
        margins.top = Math.min(200, Math.max(20, twipsToPx(getWAttr(pgMar, "top"), 72)));
        margins.right = Math.min(200, Math.max(20, twipsToPx(getWAttr(pgMar, "right"), 72)));
        margins.bottom = Math.min(200, Math.max(20, twipsToPx(getWAttr(pgMar, "bottom"), 72)));
        margins.left = Math.min(200, Math.max(20, twipsToPx(getWAttr(pgMar, "left"), 72)));
      }
    }

    const parseVmlCssLenPx = (styleStr: string, prop: "width" | "height"): number => {
      const m = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([\\d.]+)(pt|px|in|cm|mm)?`, "i").exec(
        styleStr,
      );
      if (!m) return 0;
      const val = Number(m[1]);
      if (!Number.isFinite(val) || val <= 0) return 0;
      const unit = (m[2] || "pt").toLowerCase();
      if (unit === "in") return Math.round(val * 96);
      if (unit === "cm") return Math.round((val / 2.54) * 96);
      if (unit === "mm") return Math.round((val / 25.4) * 96);
      if (unit === "pt") return Math.round((val * 96) / 72);
      return Math.round(val);
    };

    const extractDrawingOrPict = (el: Element): string => {
      const blip = findDescendant(el, "blip");
      const embedId = blip ? getWAttr(blip, "embed") || getWAttr(blip, "link") : null;
      const vImg = !embedId ? findDescendant(el, "imagedata") : null;
      const vId = vImg ? getWAttr(vImg, "id") : null;
      const rId = embedId || vId;
      const dataUrl = rId ? imageMap.get(rId) : null;
      if (!dataUrl) return "";

      const usableW = Math.max(220, pageWidthPx - margins.left - margins.right);
      const extent = findDescendant(el, "extent");
      const cx = Number(extent?.getAttribute("cx") || "0");
      const cy = Number(extent?.getAttribute("cy") || "0");

      let pxW = 0;
      let pxH = 0;
      if (cx > 0) {
        pxW = Math.min(usableW, Math.round(cx / 9525));
      } else if (cy > 0) {
        pxH = Math.round(cy / 9525);
      } else {
        const vShape = findDescendant(el, "shape") || (el.localName === "shape" ? el : null);
        const vStyle = vShape?.getAttribute("style") || "";
        if (vStyle) {
          const vw = parseVmlCssLenPx(vStyle, "width");
          const vh = parseVmlCssLenPx(vStyle, "height");
          if (vw > 8) pxW = Math.min(usableW, vw);
          if (vh > 8) pxH = vh;
        }
      }

      const imgCss: string[] = ["max-width:100%", "height:auto"];
      let alignAttr = "";

      const anchor = el.localName === "anchor" ? el : findDescendant(el, "anchor");
      if (anchor) {
        const posH = firstDirectChild(anchor, "positionH");
        const alignEl = posH ? firstDirectChild(posH, "align") : null;
        const posOffsetEl = posH ? firstDirectChild(posH, "posOffset") : null;
        const wrapSquare =
          firstDirectChild(anchor, "wrapSquare") ||
          firstDirectChild(anchor, "wrapTight") ||
          firstDirectChild(anchor, "wrapThrough");

        let hAlign = alignEl?.textContent?.trim().toLowerCase() || "";
        if (!hAlign && posOffsetEl?.textContent) {
          const offsetPx = Math.round(Number(posOffsetEl.textContent) / 9525);
          const relFrom = posH?.getAttribute("relativeFrom") || "";
          if (Number.isFinite(offsetPx) && (relFrom === "column" || relFrom === "margin" || relFrom === "page")) {
            const effW = pxW || 160;
            const centerPos = offsetPx + effW / 2;
            const containerCenter = usableW / 2;
            if (Math.abs(centerPos - containerCenter) < usableW * 0.16 && offsetPx > 28) {
              hAlign = "center";
            } else if (offsetPx + effW >= usableW * 0.72 && offsetPx > usableW * 0.35) {
              hAlign = "right";
            } else if (offsetPx >= 0 && offsetPx < usableW * 0.2) {
              hAlign = "left";
            }
          }
        }

        if (hAlign === "center") {
          imgCss.push("display:block", "margin:8px auto");
          alignAttr = ' data-align="center"';
        } else if (hAlign === "right" || hAlign === "outside") {
          if (wrapSquare) {
            imgCss.push("float:right", "display:block", "margin:4px 0 8px 14px");
          } else {
            imgCss.push("display:block", "margin:6px 0 6px auto");
          }
          alignAttr = ' data-align="right"';
        } else if (hAlign === "left" || hAlign === "inside") {
          if (wrapSquare) {
            imgCss.push("float:left", "display:block", "margin:4px 14px 8px 0");
            alignAttr = ' data-align="left"';
          } else {
            imgCss.push("display:block", "margin:6px auto 6px 0");
            alignAttr = ' data-align="left"';
          }
        } else {
          imgCss.push("display:inline-block", "vertical-align:bottom");
        }
      } else {
        imgCss.push("display:inline-block", "vertical-align:bottom");
      }

      if (pxW > 8) imgCss.push(`width:${pxW}px`);
      else if (pxH > 8) imgCss.push(`height:${pxH}px`);

      return `<img src="${dataUrl}" alt="Document image"${alignAttr} style="${imgCss.join(";")}" />`;
    };

    const renderRun = (
      rEl: Element,
      pStyleChain: ParsedStyleDef[],
      extraTableRPr?: Element,
      isHyperlink = false,
      pPrRPr?: Element,
    ): string => {
      const runStyles: ExtractedRunStyles = {};
      readRPr(defaultRPr, runStyles, theme);
      for (const s of pStyleChain) readRPr(s.rPr, runStyles, theme);
      if (extraTableRPr) readRPr(extraTableRPr, runStyles, theme);
      if (pPrRPr) readRPr(pPrRPr, runStyles, theme);

      if (isHyperlink) {
        for (const s of resolveStyleChain("Hyperlink")) readRPr(s.rPr, runStyles, theme);
        if (!hyperlinkDefaults.color && !runStyles.color) {
          runStyles.color = "#0563C1";
        }
        if (runStyles.underline === undefined) {
          runStyles.underline = true;
        }
      }

      const rPr = firstDirectChild(rEl, "rPr");
      const rStyleEl = rPr ? firstDirectChild(rPr, "rStyle") : null;
      const rStyleId = getWAttr(rStyleEl, "val");
      if (rStyleId) {
        for (const s of resolveStyleChain(rStyleId)) readRPr(s.rPr, runStyles, theme);
      }
      readRPr(rPr, runStyles, theme);

      const css: string[] = [];
      if (runStyles.fontFamily) {
        css.push(`font-family:'${runStyles.fontFamily.replace(/['"]/g, "")}',Calibri,sans-serif`);
      }
      if (runStyles.fontSizePt) {
        css.push(`font-size:${runStyles.fontSizePt}pt`);
      }
      if (runStyles.color) {
        css.push(`color:${runStyles.color}`);
      }
      const bg = runStyles.highlight || runStyles.shadingBg;
      if (bg) {
        css.push(`background-color:${bg}`);
      }

      const parts: string[] = [];
      for (let i = 0; i < rEl.children.length; i++) {
        const ch = rEl.children[i];
        if (ch.localName === "t" || ch.localName === "delText") {
          const txt = escapeHtml(ch.textContent || "");
          if (txt) parts.push(txt.replace(/\t/g, "&nbsp;&nbsp;&nbsp;&nbsp;"));
        } else if (ch.localName === "tab") {
          parts.push("&nbsp;&nbsp;&nbsp;&nbsp;");
        } else if (ch.localName === "br") {
          const brType = getWAttr(ch, "type");
          parts.push(brType === "page" ? "<!--DIU_PB-->" : "<br />");
        } else if (ch.localName === "lastRenderedPageBreak") {
          parts.push("<!--DIU_PB-->");
        } else if (ch.localName === "drawing" || ch.localName === "pict") {
          const imgHtml = extractDrawingOrPict(ch);
          if (imgHtml) parts.push(imgHtml);
        } else if (ch.localName === "AlternateContent") {
          const choice = firstDirectChild(ch, "Choice") || firstDirectChild(ch, "Fallback");
          if (choice) {
            const innerDraw =
              findDescendant(choice, "drawing") || findDescendant(choice, "pict");
            if (innerDraw) {
              const imgHtml = extractDrawingOrPict(innerDraw);
              if (imgHtml) parts.push(imgHtml);
            }
          }
        }
      }

      const inner = parts.join("");
      if (!inner) return "";

      const wrapTextRun = (seg: string) => {
        if (!seg) return "";
        let wrapped = seg;
        if (runStyles.bold) wrapped = `<strong>${wrapped}</strong>`;
        else if (pStyleChain.some((s) => s.id.toLowerCase().startsWith("heading"))) {
          // Ensure non-bold runs inside headings don't stay falsely bold from UA CSS
          css.push("font-weight:400");
        }
        if (runStyles.italic) wrapped = `<em>${wrapped}</em>`;
        if (runStyles.underline) wrapped = `<u>${wrapped}</u>`;
        if (runStyles.strike) wrapped = `<s>${wrapped}</s>`;
        if (runStyles.vertAlign === "superscript") wrapped = `<sup>${wrapped}</sup>`;
        if (runStyles.vertAlign === "subscript") wrapped = `<sub>${wrapped}</sub>`;
        return css.length > 0 ? `<span style="${css.join(";")}">${wrapped}</span>` : wrapped;
      };

      if (inner.includes("<!--DIU_PB-->")) {
        return inner.split("<!--DIU_PB-->").map(wrapTextRun).join("<!--DIU_PB-->");
      }

      return wrapTextRun(inner);
    };

    const parseHyperlinkInstr = (instr: string): string | null => {
      const m = /HYPERLINK\s+(?:\\l\s+)?"([^"]+)"/i.exec(instr) || /HYPERLINK\s+(\S+)/i.exec(instr);
      if (!m) return null;
      const target = m[1].trim();
      if (/HYPERLINK\s+\\l/i.test(instr) && !target.startsWith("#")) {
        return `#${target}`;
      }
      return target;
    };

    const renderParagraph = (
      pEl: Element,
      insideCell = false,
      extraTablePPr?: Element,
      extraTableRPr?: Element,
    ): { html: string; listType?: "bullet" | "decimal"; listLevel?: number } => {
      const pPr = firstDirectChild(pEl, "pPr");
      const pStyleEl = pPr ? firstDirectChild(pPr, "pStyle") : null;
      const explicitStyleId = getWAttr(pStyleEl, "val");
      const styleId = explicitStyleId || defaultParagraphStyleId;
      const pStyleChain = resolveStyleChain(styleId);
      const pPrRPr = pPr ? firstDirectChild(pPr, "rPr") || undefined : undefined;

      let jc: string | null = null;
      let spaceBeforePx = insideCell ? 1 : 0;
      let spaceAfterPx = insideCell ? 2 : 6;
      let lineHeight = "1.18";
      let indentLeftPx = 0;
      let indentFirstPx = 0;
      let shdBg: string | null = null;
      let borderBottomCss: string | null = null;
      let pageBreakBefore = false;
      let hasSectionBreakAfter = false;
      let numId: string | null = null;
      let ilvl = 0;

      const applyPPr = (pr: Element | null | undefined) => {
        if (!pr) return;
        const jcEl = firstDirectChild(pr, "jc");
        if (jcEl) jc = getWAttr(jcEl, "val");

        const spacingEl = firstDirectChild(pr, "spacing");
        if (spacingEl) {
          const before = getWAttr(spacingEl, "before");
          const after = getWAttr(spacingEl, "after");
          const line = getWAttr(spacingEl, "line");
          if (before !== null) spaceBeforePx = twipsToPx(before, spaceBeforePx);
          if (after !== null) spaceAfterPx = twipsToPx(after, spaceAfterPx);
          if (line && Number(line) > 0) {
            const rule = getWAttr(spacingEl, "lineRule");
            if (!rule || rule === "auto") {
              const lh = Math.max(1.0, Math.min(2.8, Number(line) / 240));
              lineHeight = lh.toFixed(2);
            } else if (rule === "exact" || rule === "atLeast") {
              const lhPx = Math.max(12, twipsToPx(line, 18));
              lineHeight = `${lhPx}px`;
            }
          }
        }

        const indEl = firstDirectChild(pr, "ind");
        if (indEl) {
          const left = getWAttr(indEl, "left") || getWAttr(indEl, "start");
          const first = getWAttr(indEl, "firstLine");
          const hanging = getWAttr(indEl, "hanging");
          if (left !== null) indentLeftPx = twipsToPx(left, indentLeftPx);
          if (first !== null) indentFirstPx = twipsToPx(first, indentFirstPx);
          else if (hanging !== null) indentFirstPx = -twipsToPx(hanging, 0);
        }

        const shdEl = firstDirectChild(pr, "shd");
        const fill = resolveColorAttr(shdEl, "fill", "themeFill", theme);
        if (fill) shdBg = fill;

        const pBdr = firstDirectChild(pr, "pBdr");
        if (pBdr) {
          const btm = parseBorderCss(firstDirectChild(pBdr, "bottom"), theme);
          if (btm && btm !== "none") borderBottomCss = btm;
        }

        if (firstDirectChild(pr, "pageBreakBefore")) {
          pageBreakBefore = true;
        }

        if (pr === pPr && firstDirectChild(pr, "sectPr")) {
          hasSectionBreakAfter = true;
        }

        const numPr = firstDirectChild(pr, "numPr");
        if (numPr) {
          const nIdEl = firstDirectChild(numPr, "numId");
          const ilvlEl = firstDirectChild(numPr, "ilvl");
          const val = getWAttr(nIdEl, "val");
          if (val && val !== "0") {
            numId = val;
            ilvl = Math.min(5, Math.max(0, Number(getWAttr(ilvlEl, "val") || "0") || 0));
          }
        }
      };

      applyPPr(defaultPPr);
      for (const s of pStyleChain) applyPPr(s.pPr);
      if (extraTablePPr) applyPPr(extraTablePPr);
      applyPPr(pPr);

      const inlinePieces: string[] = [];
      // Track complex field codes (fldChar begin -> instrText -> separate -> display runs -> end)
      let inField = false;
      let inFieldResult = false;
      let fieldInstr = "";
      let fieldDisplayRuns: string[] = [];

      const flushComplexField = () => {
        const displayHtml = fieldDisplayRuns.join("");
        const linkTarget = parseHyperlinkInstr(fieldInstr);
        if (linkTarget && displayHtml) {
          const safeHref = escapeHtml(linkTarget);
          const isExternal = /^https?:\/\/|^mailto:/i.test(linkTarget);
          inlinePieces.push(
            `<a href="${safeHref}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ""} style="color:${hyperlinkDefaults.color || "#0563C1"};text-decoration:underline">${displayHtml}</a>`,
          );
        } else if (displayHtml) {
          inlinePieces.push(displayHtml);
        }
        inField = false;
        inFieldResult = false;
        fieldInstr = "";
        fieldDisplayRuns = [];
      };

      for (let i = 0; i < pEl.children.length; i++) {
        const ch = pEl.children[i];
        if (ch.localName === "r") {
          const fldChar = firstDirectChild(ch, "fldChar");
          const fldType = getWAttr(fldChar, "fldCharType");
          if (fldType === "begin") {
            if (inField) flushComplexField();
            inField = true;
            inFieldResult = false;
            fieldInstr = "";
            fieldDisplayRuns = [];
            continue;
          }
          if (fldType === "separate" && inField) {
            inFieldResult = true;
            continue;
          }
          if (fldType === "end" && inField) {
            flushComplexField();
            continue;
          }

          if (inField && !inFieldResult) {
            const instrNodes = findAllDescendants(ch, "instrText");
            for (const n of instrNodes) {
              fieldInstr += n.textContent || "";
            }
            continue;
          }

          if (inField && inFieldResult) {
            const isHyp = Boolean(parseHyperlinkInstr(fieldInstr));
            fieldDisplayRuns.push(renderRun(ch, pStyleChain, extraTableRPr, isHyp, pPrRPr));
            continue;
          }

          inlinePieces.push(renderRun(ch, pStyleChain, extraTableRPr, false, pPrRPr));
        } else if (ch.localName === "hyperlink") {
          const hId = getWAttr(ch, "id");
          const anchor = getWAttr(ch, "anchor");
          const href = (hId && linkMap.get(hId)) || (anchor ? `#${anchor}` : "#");
          const isExternal = /^https?:\/\/|^mailto:/i.test(href);
          const linkRuns = directChildrenByLocal(ch, "r")
            .map((r) => renderRun(r, pStyleChain, extraTableRPr, true, pPrRPr))
            .join("");
          if (linkRuns) {
            inlinePieces.push(
              `<a href="${escapeHtml(href)}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ""} style="color:${hyperlinkDefaults.color || "#0563C1"};text-decoration:underline">${linkRuns}</a>`,
            );
          }
        } else if (ch.localName === "fldSimple") {
          const instr = getWAttr(ch, "instr") || "";
          const target = parseHyperlinkInstr(instr);
          const isHyp = Boolean(target);
          const fldRuns = directChildrenByLocal(ch, "r")
            .map((r) => renderRun(r, pStyleChain, extraTableRPr, isHyp, pPrRPr))
            .join("");
          if (fldRuns) {
            if (target) {
              const isExternal = /^https?:\/\/|^mailto:/i.test(target);
              inlinePieces.push(
                `<a href="${escapeHtml(target)}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ""} style="color:${hyperlinkDefaults.color || "#0563C1"};text-decoration:underline">${fldRuns}</a>`,
              );
            } else {
              inlinePieces.push(fldRuns);
            }
          }
        }
      }
      if (inField) flushComplexField();

      const contentHtml = inlinePieces.join("") || (insideCell ? "" : "<br />");

      const pCss: string[] = [];
      if (jc === "center") pCss.push("text-align:center");
      else if (jc === "right" || jc === "end") pCss.push("text-align:right");
      else if (jc === "both" || jc === "distribute") pCss.push("text-align:justify");

      pCss.push(`margin-top:${spaceBeforePx}px`);
      pCss.push(`margin-bottom:${spaceAfterPx}px`);
      pCss.push(`line-height:${lineHeight}`);
      if (indentLeftPx > 0 && !numId) pCss.push(`padding-left:${indentLeftPx}px`);
      if (indentFirstPx !== 0 && !numId) pCss.push(`text-indent:${indentFirstPx}px`);
      if (shdBg) pCss.push(`background-color:${shdBg};padding:4px 8px;border-radius:4px`);
      if (borderBottomCss) pCss.push(`border-bottom:${borderBottomCss};padding-bottom:4px`);

      const pbPrefix = pageBreakBefore && !insideCell ? '<hr data-page-break="true" />' : "";
      const pbSuffix = hasSectionBreakAfter && !insideCell ? '<hr data-page-break="true" />' : "";

      const splitTokensToBlocks = (tagName: string, attrs: string, rawInner: string) => {
        if (!rawInner.includes("<!--DIU_PB-->")) {
          return `${pbPrefix}<${tagName}${attrs}>${rawInner}</${tagName}>${pbSuffix}`;
        }
        const chunks = rawInner.split("<!--DIU_PB-->");
        return (
          pbPrefix +
          chunks
            .map((chunk) => {
              const cleaned = chunk.trim();
              if (!cleaned) return "";
              const hasVisible =
                cleaned.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, "").trim().length > 0 ||
                /<img\b/i.test(cleaned);
              if (!hasVisible) return "";
              return `<${tagName}${attrs}>${cleaned}</${tagName}>`;
            })
            .join('<hr data-page-break="true" />') +
          pbSuffix
        );
      };

      if (numId) {
        const listType = numFormatMap.get(`${numId}:${ilvl}`) || numFormatMap.get(`${numId}:0`) || "bullet";
        return {
          html: splitTokensToBlocks("li", ` style="${pCss.join(";")}"`, contentHtml),
          listType,
          listLevel: ilvl,
        };
      }

      const lowerStyle = (styleId || "").toLowerCase();
      let tag = "p";
      if (lowerStyle === "heading1" || lowerStyle === "title") tag = "h1";
      else if (lowerStyle === "heading2" || lowerStyle === "subtitle") tag = "h2";
      else if (lowerStyle === "heading3") tag = "h3";
      else if (lowerStyle === "heading4") tag = "h4";

      return {
        html: splitTokensToBlocks(tag, ` style="${pCss.join(";")}"`, contentHtml),
      };
    };

    const renderTable = (tblEl: Element): string => {
      const tblPr = firstDirectChild(tblEl, "tblPr");
      const tblStyleEl = tblPr ? firstDirectChild(tblPr, "tblStyle") : null;
      const tblStyleId = getWAttr(tblStyleEl, "val") || defaultTableStyleId;
      const tblStyleChain = resolveStyleChain(tblStyleId);

      const tblLook = tblPr ? firstDirectChild(tblPr, "tblLook") : null;
      const hasFirstRowLook = tblLook ? getWAttr(tblLook, "firstRow") !== "0" : true;
      const hasHBandLook = tblLook ? getWAttr(tblLook, "noHBand") !== "1" : true;

      // Resolve default borders from table style chain + direct tblBorders
      let defTop = "none";
      let defRight = "none";
      let defBottom = "none";
      let defLeft = "none";
      let defInsideH = "none";
      let defInsideV = "none";

      const applyTblBorders = (bordersEl: Element | null) => {
        if (!bordersEl) return;
        const t = parseBorderCss(firstDirectChild(bordersEl, "top"), theme);
        const r = parseBorderCss(firstDirectChild(bordersEl, "right"), theme);
        const b = parseBorderCss(firstDirectChild(bordersEl, "bottom"), theme);
        const l = parseBorderCss(firstDirectChild(bordersEl, "left"), theme);
        const ih = parseBorderCss(firstDirectChild(bordersEl, "insideH"), theme);
        const iv = parseBorderCss(firstDirectChild(bordersEl, "insideV"), theme);
        if (t !== null) defTop = t;
        if (r !== null) defRight = r;
        if (b !== null) defBottom = b;
        if (l !== null) defLeft = l;
        if (ih !== null) defInsideH = ih;
        if (iv !== null) defInsideV = iv;
      };

      let firstRowPPr: Element | undefined;
      let firstRowRPr: Element | undefined;
      let firstRowTcPr: Element | undefined;
      let band1TcPr: Element | undefined;

      for (const st of tblStyleChain) {
        if (st.tblPr) {
          applyTblBorders(firstDirectChild(st.tblPr, "tblBorders"));
        }
        if (st.firstRowPPr) firstRowPPr = st.firstRowPPr;
        if (st.firstRowRPr) firstRowRPr = st.firstRowRPr;
        if (st.firstRowTcPr) firstRowTcPr = st.firstRowTcPr;
        if (st.band1TcPr) band1TcPr = st.band1TcPr;
      }

      if (tblPr) {
        applyTblBorders(firstDirectChild(tblPr, "tblBorders"));
      }

      const tblGrid = firstDirectChild(tblEl, "tblGrid");
      const gridCols = tblGrid
        ? directChildrenByLocal(tblGrid, "gridCol").map((gc) => twipsToPx(getWAttr(gc, "w"), 0))
        : [];
      const totalGridPx = gridCols.reduce((a, b) => a + b, 0);

      const trEls = directChildrenByLocal(tblEl, "tr");
      const renderedRows: string[] = [];

      type CellMeta = {
        el: Element;
        colStart: number;
        colSpan: number;
        rowSpan: number;
        skip: boolean;
      };
      const rowGrid: CellMeta[][] = [];
      const activeVertical: Map<number, CellMeta> = new Map();

      trEls.forEach((trEl) => {
        const tcEls = directChildrenByLocal(trEl, "tc");
        const rowCells: CellMeta[] = [];
        let colIdx = 0;

        for (const tc of tcEls) {
          const tcPr = firstDirectChild(tc, "tcPr");
          const gridSpanEl = tcPr ? firstDirectChild(tcPr, "gridSpan") : null;
          const colSpan = Math.max(1, Number(getWAttr(gridSpanEl, "val") || "1") || 1);
          const vMergeEl = tcPr ? firstDirectChild(tcPr, "vMerge") : null;
          const vMergeVal = vMergeEl ? getWAttr(vMergeEl, "val") || "continue" : null;

          if (vMergeEl && vMergeVal !== "restart") {
            const owner = activeVertical.get(colIdx);
            if (owner) {
              owner.rowSpan += 1;
              rowCells.push({ el: tc, colStart: colIdx, colSpan, rowSpan: 1, skip: true });
              colIdx += colSpan;
              continue;
            }
          }

          const meta: CellMeta = { el: tc, colStart: colIdx, colSpan, rowSpan: 1, skip: false };
          if (vMergeEl && vMergeVal === "restart") {
            activeVertical.set(colIdx, meta);
          } else {
            activeVertical.delete(colIdx);
          }
          rowCells.push(meta);
          colIdx += colSpan;
        }
        rowGrid.push(rowCells);
      });

      rowGrid.forEach((rowCells, rIdx) => {
        const isFirstRow = rIdx === 0 && hasFirstRowLook;
        const isLastRow = rIdx === rowGrid.length - 1;
        const isOddBand = rIdx > 0 && rIdx % 2 === 1 && hasHBandLook;
        const renderedCellsInRow = rowCells.filter((m) => !m.skip);

        const cellHtmls: string[] = [];
        renderedCellsInRow.forEach((meta, visibleIdx) => {
          const tcPr = firstDirectChild(meta.el, "tcPr");
          const tcBorders = tcPr ? firstDirectChild(tcPr, "tcBorders") : null;
          const shdEl = tcPr ? firstDirectChild(tcPr, "shd") : null;
          const vAlignEl = tcPr ? firstDirectChild(tcPr, "vAlign") : null;

          const styleTcPr = isFirstRow ? firstRowTcPr : isOddBand ? band1TcPr : undefined;
          const styleTcBorders = styleTcPr ? firstDirectChild(styleTcPr, "tcBorders") : null;
          const styleShdEl = styleTcPr ? firstDirectChild(styleTcPr, "shd") : null;

          const bTop =
            parseBorderCss(tcBorders ? firstDirectChild(tcBorders, "top") : null, theme) ??
            parseBorderCss(styleTcBorders ? firstDirectChild(styleTcBorders, "top") : null, theme) ??
            (rIdx === 0 ? defTop : defInsideH);
          const bBottom =
            parseBorderCss(tcBorders ? firstDirectChild(tcBorders, "bottom") : null, theme) ??
            parseBorderCss(styleTcBorders ? firstDirectChild(styleTcBorders, "bottom") : null, theme) ??
            (isLastRow ? defBottom : defInsideH);
          const bLeft =
            parseBorderCss(tcBorders ? firstDirectChild(tcBorders, "left") : null, theme) ??
            parseBorderCss(styleTcBorders ? firstDirectChild(styleTcBorders, "left") : null, theme) ??
            (visibleIdx === 0 ? defLeft : defInsideV);
          const bRight =
            parseBorderCss(tcBorders ? firstDirectChild(tcBorders, "right") : null, theme) ??
            parseBorderCss(styleTcBorders ? firstDirectChild(styleTcBorders, "right") : null, theme) ??
            (visibleIdx === renderedCellsInRow.length - 1 ? defRight : defInsideV);

          const cellCss: string[] = [
            `border-top:${bTop}`,
            `border-bottom:${bBottom}`,
            `border-left:${bLeft}`,
            `border-right:${bRight}`,
            "padding:6px 9px",
          ];

          const cellBg =
            resolveColorAttr(shdEl, "fill", "themeFill", theme) ||
            resolveColorAttr(styleShdEl, "fill", "themeFill", theme);
          if (cellBg) {
            cellCss.push(`background-color:${cellBg}`);
          }

          const vAlign = getWAttr(vAlignEl, "val");
          if (vAlign === "center") cellCss.push("vertical-align:middle");
          else if (vAlign === "bottom") cellCss.push("vertical-align:bottom");
          else cellCss.push("vertical-align:top");

          if (totalGridPx > 0 && gridCols.length > 0) {
            let spanWidth = 0;
            for (let k = meta.colStart; k < meta.colStart + meta.colSpan; k++) {
              spanWidth += gridCols[k] || 0;
            }
            if (spanWidth > 0) {
              const pct = ((spanWidth / totalGridPx) * 100).toFixed(1);
              cellCss.push(`width:${pct}%`);
            }
          }

          const cellInnerParts: string[] = [];
          for (let ci = 0; ci < meta.el.children.length; ci++) {
            const node = meta.el.children[ci];
            if (node.localName === "p") {
              cellInnerParts.push(
                renderParagraph(
                  node,
                  true,
                  isFirstRow ? firstRowPPr : undefined,
                  isFirstRow ? firstRowRPr : undefined,
                ).html,
              );
            } else if (node.localName === "tbl") {
              cellInnerParts.push(renderTable(node));
            }
          }

          const spanAttrs = [
            meta.colSpan > 1 ? `colspan="${meta.colSpan}"` : "",
            meta.rowSpan > 1 ? `rowspan="${meta.rowSpan}"` : "",
          ]
            .filter(Boolean)
            .join(" ");

          cellHtmls.push(
            `<td ${spanAttrs} style="${cellCss.join(";")}">${cellInnerParts.join("") || '<p style="margin:0"><br /></p>'}</td>`,
          );
        });

        renderedRows.push(`<tr>${cellHtmls.join("")}</tr>`);
      });

      return `<table style="width:100%;border-collapse:collapse;margin:8px 0 12px;table-layout:fixed">${renderedRows.join("")}</table>`;
    };

    const blocks: string[] = [];
    let pendingListType: "bullet" | "decimal" | null = null;
    let pendingListLevel = 0;
    let pendingListItems: string[] = [];

    const flushList = () => {
      if (pendingListType && pendingListItems.length > 0) {
        const tag = pendingListType === "decimal" ? "ol" : "ul";
        const padLeft = 24 + pendingListLevel * 20;
        blocks.push(
          `<${tag} style="margin:6px 0 10px;padding-left:${padLeft}px;list-style-type:${pendingListType === "decimal" ? "decimal" : "disc"}">${pendingListItems.join("")}</${tag}>`,
        );
      }
      pendingListType = null;
      pendingListLevel = 0;
      pendingListItems = [];
    };

    for (let i = 0; i < body.children.length; i++) {
      const node = body.children[i];
      if (node.localName === "p") {
        const res = renderParagraph(node, false);
        if (res.listType) {
          const lvl = res.listLevel ?? 0;
          if (pendingListType && (pendingListType !== res.listType || pendingListLevel !== lvl)) {
            flushList();
          }
          pendingListType = res.listType;
          pendingListLevel = lvl;
          pendingListItems.push(res.html);
        } else {
          flushList();
          blocks.push(res.html);
        }
      } else if (node.localName === "tbl") {
        flushList();
        blocks.push(renderTable(node));
      } else if (node.localName === "sdt") {
        flushList();
        const contentEl = firstDirectChild(node, "sdtContent");
        if (contentEl) {
          for (let si = 0; si < contentEl.children.length; si++) {
            const sub = contentEl.children[si];
            if (sub.localName === "p") {
              blocks.push(renderParagraph(sub, false).html);
            } else if (sub.localName === "tbl") {
              blocks.push(renderTable(sub));
            } else {
              for (const nestedP of findAllDescendants(sub, "p")) {
                blocks.push(renderParagraph(nestedP, false).html);
              }
            }
          }
        }
      }
    }
    flushList();

    const rawJoined = (blocks.join("") || "<p><br /></p>")
      .replace(
        /(<hr data-page-break="true"\s*\/?>)\s*(?:<(?:p|h[1-4])[^>]*>(?:\s|<br\s*\/?>|&nbsp;)*<\/(?:p|h[1-4])>\s*)+(?=<hr data-page-break="true"\s*\/?>)/gi,
        "$1",
      )
      .replace(/(?:<hr data-page-break="true"\s*\/?>\s*){2,}/g, '<hr data-page-break="true" />');

    return {
      html: rawJoined.replace(/^(?:<hr data-page-break="true"\s*\/?>\s*)+/, ""),
      margins,
      pageWidthPx,
      pageHeightPx,
      defaultFontFamily,
      defaultFontSizePt,
    };
  } catch (err) {
    console.warn("High-fidelity OOXML parse fallback to mammoth:", err);
    const mammoth = await import("mammoth");
    const result = await mammoth.convertToHtml({ arrayBuffer });
    return {
      html: (result.value || "").trim() || "<p><br /></p>",
      margins: { ...DEFAULT_DOC_MARGINS },
      pageWidthPx: A4_WIDTH_PX,
      pageHeightPx: A4_HEIGHT_PX,
      defaultFontFamily: "Calibri",
      defaultFontSizePt: 11,
    };
  }
}

export interface DocRenderDefaults {
  defaultFontFamily?: string;
  defaultFontSizePt?: number;
}

function buildDocSheetStyles(margins: DocPageMargins, defaults: DocRenderDefaults = {}): string {
  const fontFam = (defaults.defaultFontFamily || "Calibri").replace(/"/g, "");
  const fontSizePt = defaults.defaultFontSizePt || 11;
  return `
    .diu-doc-sheet {
      font-family: "${fontFam}", Calibri, "Segoe UI", Arial, "Noto Sans Bengali", sans-serif;
      font-size: ${fontSizePt}pt;
      line-height: 1.25;
      color: #111827;
      word-break: break-word;
      box-sizing: border-box;
    }
    :where(.diu-doc-sheet h1) {
      font-size: 20pt;
      font-weight: 700;
      line-height: 1.2;
      margin: 0 0 8px;
    }
    :where(.diu-doc-sheet h2) {
      font-size: 15pt;
      font-weight: 700;
      line-height: 1.25;
      margin: 10px 0 6px;
    }
    :where(.diu-doc-sheet h3), :where(.diu-doc-sheet h4) {
      font-size: 12.5pt;
      font-weight: 700;
      line-height: 1.3;
      margin: 8px 0 4px;
    }
    .diu-doc-sheet h1, .diu-doc-sheet h2, .diu-doc-sheet h3, .diu-doc-sheet h4 {
      font-family: inherit;
      letter-spacing: normal;
      margin: 0;
    }
    .diu-doc-sheet p {
      margin: 0 0 6px;
    }
    .diu-doc-sheet ul {
      list-style-type: disc;
      padding-left: 24px;
      margin: 0 0 10px;
    }
    .diu-doc-sheet ol {
      list-style-type: decimal;
      padding-left: 24px;
      margin: 0 0 10px;
    }
    .diu-doc-sheet blockquote {
      border-left: 3px solid #cbd5e1;
      padding-left: 14px;
      margin: 10px 0;
      color: #475569;
      font-style: italic;
    }
    .diu-doc-sheet table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0 12px;
      clear: both;
    }
    .diu-doc-sheet img {
      max-width: 100%;
      height: auto;
    }
    .diu-doc-sheet hr {
      border: 0;
      border-top: 1px solid #cbd5e1;
      margin: 14px 0;
      clear: both;
    }
    .diu-doc-sheet a {
      color: #0563C1;
      text-decoration: underline;
    }
    .diu-doc-sheet mark {
      padding: 0 2px;
      border-radius: 2px;
    }
    .diu-doc-sheet-pad {
      padding: ${margins.top}px ${margins.right}px ${margins.bottom}px ${margins.left}px;
    }
  `;
}

function applyBaselineFix(): () => void {
  const styleFix = document.createElement("style");
  styleFix.textContent = `
    .diu-doc-sheet img:not([data-align]) { display: inline-block; vertical-align: bottom; }
  `;
  document.head.appendChild(styleFix);
  return () => {
    styleFix.remove();
  };
}

async function waitForAssets(root: HTMLElement): Promise<void> {
  if (
    typeof document !== "undefined" &&
    (document as { fonts?: { ready: Promise<unknown> } }).fonts?.ready
  ) {
    await (document as { fonts?: { ready: Promise<unknown> } }).fonts!.ready;
  }
  const imgs = Array.from(root.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalHeight !== 0) return Promise.resolve();
      return new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    }),
  );
  await new Promise((r) => setTimeout(r, 40));
}

export async function renderHtmlToPdfBytes(
  html: string,
  margins: DocPageMargins = DEFAULT_DOC_MARGINS,
  defaults: DocRenderDefaults = {},
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-99999px";
  host.style.top = "0";
  host.style.width = `${A4_WIDTH_PX}px`;
  host.style.pointerEvents = "none";
  host.style.opacity = "0";

  const styleEl = document.createElement("style");
  styleEl.textContent = buildDocSheetStyles(margins, defaults);
  host.appendChild(styleEl);

  const usableWidth = Math.max(200, A4_WIDTH_PX - margins.left - margins.right);
  const usableHeight = Math.max(260, A4_HEIGHT_PX - margins.top - margins.bottom);

  const measureWrap = document.createElement("div");
  measureWrap.className = "diu-doc-sheet";
  measureWrap.style.width = `${usableWidth}px`;
  measureWrap.style.background = "#ffffff";
  measureWrap.innerHTML = html.trim() || "<p>&nbsp;</p>";
  host.appendChild(measureWrap);
  document.body.appendChild(host);

  const cleanupFix = applyBaselineFix();

  try {
    await waitForAssets(measureWrap);

    const children = Array.from(measureWrap.children) as HTMLElement[];
    const pagesNodes: HTMLElement[][] = [];
    let currentBucket: HTMLElement[] = [];
    let currentHeight = 0;

    for (const child of children) {
      if (
        (child.tagName.toUpperCase() === "HR" && child.dataset.pageBreak === "true") ||
        child.querySelector('[data-page-break="true"]')
      ) {
        if (currentBucket.length > 0) pagesNodes.push(currentBucket);
        currentBucket = [];
        currentHeight = 0;
        continue;
      }

      const cs = window.getComputedStyle(child);
      const mt = parseFloat(cs.marginTop || "0") || 0;
      const mb = parseFloat(cs.marginBottom || "0") || 0;
      const blockHeight = child.getBoundingClientRect().height + mt + mb;

      if (currentBucket.length > 0 && currentHeight + blockHeight > usableHeight) {
        pagesNodes.push(currentBucket);
        currentBucket = [child.cloneNode(true) as HTMLElement];
        currentHeight = blockHeight;
      } else {
        currentBucket.push(child.cloneNode(true) as HTMLElement);
        currentHeight += blockHeight;
      }
    }

    if (currentBucket.length > 0 || pagesNodes.length === 0) {
      pagesNodes.push(currentBucket);
    }

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    let totalPagesAdded = 0;

    for (const bucket of pagesNodes) {
      const pageEl = document.createElement("div");
      pageEl.className = "diu-doc-sheet";
      pageEl.style.width = `${A4_WIDTH_PX}px`;
      pageEl.style.minHeight = `${A4_HEIGHT_PX}px`;
      pageEl.style.padding = `${margins.top}px ${margins.right}px ${margins.bottom}px ${margins.left}px`;
      pageEl.style.background = "#ffffff";
      pageEl.style.boxSizing = "border-box";

      if (bucket.length === 0) {
        const emptyP = document.createElement("p");
        emptyP.innerHTML = "&nbsp;";
        pageEl.appendChild(emptyP);
      } else {
        for (const node of bucket) {
          pageEl.appendChild(node);
        }
      }

      host.appendChild(pageEl);
      await waitForAssets(pageEl);

      const fullCanvas = await html2canvas(pageEl, {
        scale: 2.0,
        width: A4_WIDTH_PX,
        height: Math.max(A4_HEIGHT_PX, pageEl.scrollHeight),
        scrollX: 0,
        scrollY: 0,
        windowWidth: A4_WIDTH_PX,
        windowHeight: Math.max(A4_HEIGHT_PX, pageEl.scrollHeight),
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      host.removeChild(pageEl);

      const pageCanvasHeight = Math.round(A4_HEIGHT_PX * 2.0);
      const totalSlices = Math.max(1, Math.ceil(fullCanvas.height / pageCanvasHeight));

      for (let s = 0; s < totalSlices; s++) {
        const sliceHeight = Math.min(
          pageCanvasHeight,
          fullCanvas.height - s * pageCanvasHeight,
        );
        if (sliceHeight <= 4 && totalSlices > 1) continue;

        let dataUrl: string;
        if (totalSlices === 1 && fullCanvas.height === pageCanvasHeight) {
          dataUrl = fullCanvas.toDataURL("image/jpeg", 0.96);
        } else {
          const sliceCanvas = document.createElement("canvas");
          sliceCanvas.width = fullCanvas.width;
          sliceCanvas.height = pageCanvasHeight;
          const ctx = sliceCanvas.getContext("2d");
          if (ctx) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
              fullCanvas,
              0,
              s * pageCanvasHeight,
              fullCanvas.width,
              sliceHeight,
              0,
              0,
              fullCanvas.width,
              sliceHeight,
            );
          }
          dataUrl = sliceCanvas.toDataURL("image/jpeg", 0.96);
        }

        if (totalPagesAdded > 0) {
          pdf.addPage("a4", "portrait");
        }
        pdf.addImage(dataUrl, "JPEG", 0, 0, 210, 297);
        totalPagesAdded += 1;
      }
    }

    const bytes = new Uint8Array(pdf.output("arraybuffer"));
    return {
      bytes,
      pageCount: Math.max(1, totalPagesAdded),
    };
  } finally {
    cleanupFix();
    host.remove();
  }
}

interface InlineStyleFlags {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
  superScript?: boolean;
  subScript?: boolean;
  color?: string;
  highlightBg?: string;
  fontFamily?: string;
  sizeHalfPt?: number;
}

function normalizeCssColorHex(colorStr: string): string | undefined {
  const c = colorStr.trim();
  if (!c || c === "transparent") return undefined;
  const hexMatch = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(c);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3) {
      return `${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toUpperCase();
    }
    return h.toUpperCase();
  }
  const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(c);
  if (rgbMatch) {
    if (/^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/i.test(c)) return undefined;
    const r = Math.min(255, Number(rgbMatch[1])).toString(16).padStart(2, "0");
    const g = Math.min(255, Number(rgbMatch[2])).toString(16).padStart(2, "0");
    const b = Math.min(255, Number(rgbMatch[3])).toString(16).padStart(2, "0");
    return `${r}${g}${b}`.toUpperCase();
  }
  return undefined;
}

function parseFontSizeHalfPt(val: string): number | undefined {
  const s = val.trim().toLowerCase();
  const ptMatch = /^([\d.]+)pt$/.exec(s);
  if (ptMatch) return Math.round(Number(ptMatch[1]) * 2);
  const pxMatch = /^([\d.]+)px$/.exec(s);
  if (pxMatch) return Math.round(Number(pxMatch[1]) * 0.75 * 2);
  return undefined;
}

function collectTextRuns(node: Node, inherited: InlineStyleFlags = {}): (TextRun | ImageRun)[] {
  const runs: (TextRun | ImageRun)[] = [];

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (!text) return runs;
    const hlName = inherited.highlightBg ? HEX_TO_HIGHLIGHT_NAME[inherited.highlightBg] : undefined;
    runs.push(
      new TextRun({
        text,
        bold: inherited.bold,
        italics: inherited.italics,
        underline: inherited.underline ? { type: UnderlineType.SINGLE } : undefined,
        strike: inherited.strike,
        superScript: inherited.superScript,
        subScript: inherited.subScript,
        font: inherited.code ? "Consolas" : inherited.fontFamily || "Calibri",
        size: inherited.sizeHalfPt || 22,
        color: inherited.color || "111827",
        highlight: hlName as never,
        shading:
          !hlName && inherited.highlightBg
            ? { type: ShadingType.CLEAR, fill: inherited.highlightBg, color: "auto" }
            : undefined,
      }),
    );
    return runs;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return runs;
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();

  if (tag === "BR") {
    runs.push(new TextRun({ break: 1 }));
    return runs;
  }

  if (tag === "IMG") {
    const src = el.getAttribute("src") || "";
    const match = /^data:image\/(png|jpe?g|gif|webp);base64,(.+)$/i.exec(src);
    if (match) {
      try {
        const binary = atob(match[2]);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const type = match[1].toLowerCase().startsWith("png") ? "png" : "jpg";
        const wAttr = parseInt(el.style?.width || el.getAttribute("width") || "0", 10);
        const hAttr = parseInt(el.style?.height || el.getAttribute("height") || "0", 10);
        const width = wAttr > 20 ? Math.min(600, wAttr) : 420;
        const height = hAttr > 20 ? Math.min(720, hAttr) : Math.round(width * 0.62);
        runs.push(
          new ImageRun({
            type,
            data: bytes,
            transformation: { width, height },
          }),
        );
      } catch {
        // Ignore invalid image data
      }
    }
    return runs;
  }

  const nextFlags: InlineStyleFlags = { ...inherited };
  if (tag === "STRONG" || tag === "B") nextFlags.bold = true;
  if (tag === "EM" || tag === "I") nextFlags.italics = true;
  if (tag === "U") nextFlags.underline = true;
  if (tag === "S" || tag === "DEL" || tag === "STRIKE") nextFlags.strike = true;
  if (tag === "CODE") nextFlags.code = true;
  if (tag === "SUP") nextFlags.superScript = true;
  if (tag === "SUB") nextFlags.subScript = true;
  if (tag === "MARK") nextFlags.highlightBg = "FEF08A";
  if (tag === "A") {
    nextFlags.underline = true;
    nextFlags.color = "2563EB";
  }

  if (tag === "FONT") {
    const face = el.getAttribute("face");
    const col = el.getAttribute("color");
    if (face) nextFlags.fontFamily = face.split(",")[0].replace(/['"]/g, "").trim();
    if (col) {
      const hex = normalizeCssColorHex(col);
      if (hex) nextFlags.color = hex;
    }
  }

  if (el.style) {
    if (el.style.fontWeight === "bold" || Number(el.style.fontWeight) >= 600) nextFlags.bold = true;
    if (el.style.fontStyle === "italic") nextFlags.italics = true;
    if (el.style.textDecoration?.includes("underline")) nextFlags.underline = true;
    if (el.style.textDecoration?.includes("line-through")) nextFlags.strike = true;
    if (el.style.fontFamily) {
      const primary = el.style.fontFamily.split(",")[0].replace(/['"]/g, "").trim();
      if (primary) nextFlags.fontFamily = primary;
    }
    if (el.style.fontSize) {
      const hp = parseFontSizeHalfPt(el.style.fontSize);
      if (hp) nextFlags.sizeHalfPt = hp;
    }
    if (el.style.color) {
      const hex = normalizeCssColorHex(el.style.color);
      if (hex) nextFlags.color = hex;
    }
    if (el.style.backgroundColor) {
      const bgHex = normalizeCssColorHex(el.style.backgroundColor);
      if (bgHex && bgHex !== "FFFFFF") nextFlags.highlightBg = bgHex;
    }
  }

  for (const child of Array.from(el.childNodes)) {
    runs.push(...collectTextRuns(child, nextFlags));
  }
  return runs;
}

function getAlignment(el: HTMLElement): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const align = (el.style?.textAlign || el.getAttribute("align") || "").toLowerCase();
  if (align === "center") return AlignmentType.CENTER;
  if (align === "right") return AlignmentType.RIGHT;
  if (align === "justify") return AlignmentType.JUSTIFIED;
  if (align === "left") return AlignmentType.LEFT;
  return undefined;
}

export async function exportHtmlToDocx(
  html: string,
  fileName: string,
  margins: DocPageMargins = DEFAULT_DOC_MARGINS,
): Promise<void> {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(html || "<p></p>", "text/html");
  const children: (Paragraph | Table)[] = [];

  const pushParagraph = (el: HTMLElement, extra?: Record<string, unknown>) => {
    const runs = collectTextRuns(el);
    const bgHex = el.style?.backgroundColor ? normalizeCssColorHex(el.style.backgroundColor) : undefined;
    children.push(
      new Paragraph({
        alignment: getAlignment(el),
        spacing: { after: 140, line: 276 },
        shading: bgHex && bgHex !== "FFFFFF" ? { type: ShadingType.CLEAR, fill: bgHex, color: "auto" } : undefined,
        children: runs.length > 0 ? runs : [new TextRun("")],
        ...extra,
      }),
    );
  };

  const processBlock = (el: HTMLElement) => {
    const tag = el.tagName.toUpperCase();
    if (tag === "H1") {
      pushParagraph(el, { heading: HeadingLevel.HEADING_1, spacing: { before: 200, after: 120 } });
    } else if (tag === "H2") {
      pushParagraph(el, { heading: HeadingLevel.HEADING_2, spacing: { before: 180, after: 100 } });
    } else if (tag === "H3" || tag === "H4") {
      pushParagraph(el, { heading: HeadingLevel.HEADING_3, spacing: { before: 140, after: 80 } });
    } else if (tag === "UL" || tag === "OL") {
      const items = Array.from(el.children).filter((c) => c.tagName.toUpperCase() === "LI");
      items.forEach((li, idx) => {
        const prefix = tag === "OL" ? `${idx + 1}. ` : "• ";
        const runs = collectTextRuns(li);
        children.push(
          new Paragraph({
            alignment: getAlignment(li as HTMLElement),
            indent: { left: 420, hanging: 220 },
            spacing: { after: 80, line: 264 },
            children: [new TextRun({ text: prefix, font: "Calibri", size: 22 }), ...runs],
          }),
        );
      });
    } else if (tag === "BLOCKQUOTE") {
      pushParagraph(el, {
        indent: { left: 480 },
        border: {
          left: { style: BorderStyle.SINGLE, size: 12, color: "CBD5E1", space: 10 },
        },
      });
    } else if (tag === "HR") {
      if (el.dataset.pageBreak === "true") {
        children.push(new Paragraph({ children: [new PageBreak()] }));
      } else {
        children.push(
          new Paragraph({
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" } },
            spacing: { before: 120, after: 120 },
            children: [],
          }),
        );
      }
    } else if (tag === "TABLE") {
      const rows = Array.from(el.querySelectorAll("tr")).map((tr) => {
        const cells = Array.from(tr.children).filter((c) =>
          ["TD", "TH"].includes(c.tagName.toUpperCase()),
        ) as HTMLElement[];
        return new TableRow({
          children: cells.map((cell) => {
            const isHeader = cell.tagName.toUpperCase() === "TH";
            const cellBg = cell.style?.backgroundColor ? normalizeCssColorHex(cell.style.backgroundColor) : undefined;
            const colSpan = Math.max(1, Number(cell.getAttribute("colspan") || "1") || 1);
            const rowSpan = Math.max(1, Number(cell.getAttribute("rowspan") || "1") || 1);
            const vAlignCss = cell.style?.verticalAlign;
            const verticalAlign =
              vAlignCss === "middle"
                ? VerticalAlign.CENTER
                : vAlignCss === "bottom"
                  ? VerticalAlign.BOTTOM
                  : VerticalAlign.TOP;

            const innerParagraphs: Paragraph[] = [];
            const pNodes = Array.from(cell.children).filter((ch) =>
              ["P", "H1", "H2", "H3", "H4", "DIV"].includes(ch.tagName.toUpperCase()),
            ) as HTMLElement[];

            if (pNodes.length > 0) {
              pNodes.forEach((pn) => {
                const runs = collectTextRuns(pn, isHeader ? { bold: true } : {});
                innerParagraphs.push(
                  new Paragraph({
                    alignment: getAlignment(pn),
                    spacing: { after: 60 },
                    children: runs.length > 0 ? runs : [new TextRun("")],
                  }),
                );
              });
            } else {
              const runs = collectTextRuns(cell, isHeader ? { bold: true } : {});
              innerParagraphs.push(
                new Paragraph({
                  children: runs.length > 0 ? runs : [new TextRun("")],
                }),
              );
            }

            return new TableCell({
              columnSpan: colSpan > 1 ? colSpan : undefined,
              rowSpan: rowSpan > 1 ? rowSpan : undefined,
              verticalAlign,
              shading:
                cellBg && cellBg !== "FFFFFF"
                  ? { type: ShadingType.CLEAR, fill: cellBg, color: "auto" }
                  : isHeader
                    ? { type: ShadingType.CLEAR, fill: "F1F5F9", color: "auto" }
                    : undefined,
              width: { size: Math.floor(100 / Math.max(1, cells.length)), type: WidthType.PERCENTAGE },
              margins: { top: 90, bottom: 90, left: 120, right: 120 },
              children: innerParagraphs,
            });
          }),
        });
      });
      if (rows.length > 0) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows,
          }),
        );
      }
    } else if (tag === "PRE") {
      children.push(
        new Paragraph({
          spacing: { after: 140 },
          children: [
            new TextRun({
              text: el.textContent ?? "",
              font: "Consolas",
              size: 20,
            }),
          ],
        }),
      );
    } else {
      pushParagraph(el);
    }
  };

  for (const node of Array.from(parsed.body.children)) {
    processBlock(node as HTMLElement);
  }

  if (children.length === 0) {
    children.push(new Paragraph({ children: [new TextRun("")] }));
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: Math.round(margins.top * 15),
              right: Math.round(margins.right * 15),
              bottom: Math.round(margins.bottom * 15),
              left: Math.round(margins.left * 15),
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = fileName.toLowerCase().endsWith(".docx") ? fileName : `${fileName}.docx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function splitHtmlIntoPages(
  html: string,
  margins: DocPageMargins = DEFAULT_DOC_MARGINS,
  defaults: DocRenderDefaults = {},
): string[] {
  if (typeof document === "undefined") return [html || "<p><br /></p>"];

  const usableWidth = Math.max(200, A4_WIDTH_PX - margins.left - margins.right);
  const usableHeight = Math.max(260, A4_HEIGHT_PX - margins.top - margins.bottom);

  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-99999px";
  host.style.top = "0";
  host.style.width = `${A4_WIDTH_PX}px`;
  host.style.pointerEvents = "none";
  host.style.opacity = "0";

  const styleEl = document.createElement("style");
  styleEl.textContent = buildDocSheetStyles(margins, defaults);
  host.appendChild(styleEl);

  const measureWrap = document.createElement("div");
  measureWrap.className = "diu-doc-sheet";
  measureWrap.style.width = `${usableWidth}px`;
  measureWrap.innerHTML = (html || "").trim() || "<p><br /></p>";
  host.appendChild(measureWrap);
  document.body.appendChild(host);

  try {
    const children = Array.from(measureWrap.children) as HTMLElement[];
    const pages: string[] = [];
    let bucket: HTMLElement[] = [];
    let currentHeight = 0;

    const hasVisibleNodeContent = (nodes: HTMLElement[]) =>
      nodes.some(
        (n) =>
          (n.textContent ?? "").replace(/\u00a0/g, "").trim().length > 0 ||
          Boolean(n.querySelector("img, table, svg")),
      );

    for (const child of children) {
      const isBreak =
        (child.tagName.toUpperCase() === "HR" && child.dataset.pageBreak === "true") ||
        Boolean(child.querySelector('[data-page-break="true"]'));

      if (isBreak) {
        if (bucket.length > 0) {
          pages.push(bucket.map((n) => n.outerHTML).join(""));
        }
        bucket = [];
        currentHeight = 0;
        continue;
      }

      const cs = window.getComputedStyle(child);
      const mt = parseFloat(cs.marginTop || "0") || 0;
      const mb = parseFloat(cs.marginBottom || "0") || 0;
      const blockHeight = child.getBoundingClientRect().height + mt + mb;

      if (bucket.length > 0 && currentHeight + blockHeight > usableHeight) {
        pages.push(bucket.map((n) => n.outerHTML).join(""));
        bucket = [child];
        currentHeight = blockHeight;
      } else {
        bucket.push(child);
        currentHeight += blockHeight;
      }
    }

    if (bucket.length > 0 && (pages.length === 0 || hasVisibleNodeContent(bucket))) {
      pages.push(bucket.map((n) => n.outerHTML).join(""));
    }

    return pages.length > 0 ? pages : ["<p><br /></p>"];
  } finally {
    host.remove();
  }
}

export interface PageBreakMarker {
  pageNum: number;
  topPx: number;
  isHardBreak: boolean;
}

export function measureHtmlPageBreaks(
  containerEl: HTMLElement,
  margins: DocPageMargins,
): { breakMarkers: PageBreakMarker[]; totalPages: number } {
  const usableHeight = Math.max(260, A4_HEIGHT_PX - margins.top - margins.bottom);
  const children = Array.from(containerEl.children) as HTMLElement[];

  const markers: PageBreakMarker[] = [];
  let pageNum = 1;
  let bucketHeight = 0;
  let hasContentInBucket = false;

  const containerTop = containerEl.getBoundingClientRect().top;
  const scaleFactor =
    containerEl.offsetWidth > 0
      ? containerEl.getBoundingClientRect().width / containerEl.offsetWidth
      : 1;
  const invScale = scaleFactor > 0 ? 1 / scaleFactor : 1;

  for (let idx = 0; idx < children.length; idx++) {
    const child = children[idx];
    const isHardBreak =
      (child.tagName.toUpperCase() === "HR" && child.dataset.pageBreak === "true") ||
      Boolean(child.querySelector('[data-page-break="true"]'));

    if (isHardBreak) {
      if (hasContentInBucket || idx < children.length - 1) {
        const rect = child.getBoundingClientRect();
        const topPx = Math.max(0, Math.round((rect.top - containerTop) * invScale));
        pageNum += 1;
        markers.push({ pageNum, topPx, isHardBreak: true });
      }
      bucketHeight = 0;
      hasContentInBucket = false;
      continue;
    }

    const cs = window.getComputedStyle(child);
    const mt = parseFloat(cs.marginTop || "0") || 0;
    const mb = parseFloat(cs.marginBottom || "0") || 0;
    const rect = child.getBoundingClientRect();
    const blockHeight = rect.height * invScale + mt + mb;

    if (hasContentInBucket && bucketHeight + blockHeight > usableHeight) {
      const topPx = Math.max(0, Math.round((rect.top - containerTop) * invScale) - 6);
      pageNum += 1;
      markers.push({ pageNum, topPx, isHardBreak: false });
      bucketHeight = blockHeight;
      hasContentInBucket = true;
    } else {
      bucketHeight += blockHeight;
      hasContentInBucket = true;
    }
  }

  return {
    breakMarkers: markers,
    totalPages: Math.max(1, pageNum),
  };
}
