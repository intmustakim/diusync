/** Browser-side document parsing. Runs only after user interaction in the admin panel. */

export interface ParsedDocument {
  /** Plain-text/table dump chunks, each safe to send to the AI in one request. */
  chunks: string[];
  /** Base64 PNG page images used as OCR fallback for scanned PDFs. */
  images: string[];
  pages: number;
  method: string;
}

/** Smaller blocks + overlap: large routines lose rows when a block cuts a table. */
const CHUNK_SIZE = 9000;
const CHUNK_OVERLAP = 1600;

function chunkText(text: string): string[] {
  const clean = text.replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];
  const lines = clean.split("\n");
  const chunks: string[] = [];
  let current: string[] = [];
  let size = 0;

  const flush = () => {
    if (!current.length) return;
    chunks.push(current.join("\n"));
    // Carry the tail of this block into the next one so a table split across
    // the boundary is still readable in full by at least one request.
    const tail: string[] = [];
    let tailSize = 0;
    for (let i = current.length - 1; i >= 0 && tailSize < CHUNK_OVERLAP; i--) {
      const line = current[i] ?? "";
      tail.unshift(line);
      tailSize += line.length + 1;
    }
    current = tail;
    size = tailSize;
  };

  let lastHeader = "";
  for (const line of lines) {
    if (/^---\s*(Page|Sheet)/i.test(line)) lastHeader = line;
    if (size + line.length + 1 > CHUNK_SIZE && size > 0) {
      flush();
      if (lastHeader && !current.some((item) => item === lastHeader)) {
        current.unshift(`${lastHeader} (continued)`);
        size += lastHeader.length + 13;
      }
    }
    current.push(line);
    size += line.length + 1;
  }
  if (current.length) chunks.push(current.join("\n"));
  return chunks.filter((chunk) => chunk.replace(/[|\s]/g, "").length > 0);
}

async function parsePdf(
  file: File,
  onProgress?: (message: string) => void,
): Promise<ParsedDocument> {
  const pdfjs = await import("pdfjs-dist");
  // @ts-ignore
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  const texts: string[] = [];

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
    onProgress?.(`Reading page ${pageNumber} of ${doc.numPages}`);
    const page = await doc.getPage(pageNumber);
    const content = await page.getTextContent();
    const items = content.items as { str?: string; transform?: number[] }[];

    // Group text items into visual rows so table structure survives.
    const rows = new Map<number, { x: number; str: string }[]>();
    for (const item of items) {
      if (!item.str || !item.transform) continue;
      const y = Math.round((item.transform[5] ?? 0) / 4) * 4;
      const bucket = rows.get(y) ?? [];
      bucket.push({ x: item.transform[4] ?? 0, str: item.str });
      rows.set(y, bucket);
    }
    const pageText = [...rows.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([, cells]) =>
        cells
          .sort((a, b) => a.x - b.x)
          .map((c) => c.str.trim())
          .filter(Boolean)
          .join(" | "),
      )
      .filter((line) => line.trim().length > 0)
      .join("\n");

    texts.push(`--- Page ${pageNumber} ---\n${pageText}`);
  }

  const combined = texts.join("\n\n");
  const meaningful = combined.replace(/--- Page \d+ ---/g, "").trim();

  // Scanned / image PDF: render pages to images for OCR-by-vision.
  if (meaningful.length < 200) {
    onProgress?.("No text layer found — rendering pages for OCR");
    const images: string[] = [];
    const maxPages = Math.min(doc.numPages, 40);
    for (let pageNumber = 1; pageNumber <= maxPages; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const context = canvas.getContext("2d");
      if (!context) continue;
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      images.push(canvas.toDataURL("image/png").split(",")[1] ?? "");
    }
    return { chunks: [], images, pages: doc.numPages, method: "pdf-ocr" };
  }

  return {
    chunks: chunkText(combined),
    images: [],
    pages: doc.numPages,
    method: "pdf-text",
  };
}

async function parseSpreadsheet(file: File): Promise<ParsedDocument> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: false });
  const parts: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
      header: 1,
      defval: "",
      blankrows: false,
});
    const lines = rows
      .map((row) => row.map((cell) => String(cell ?? "").trim()).join(" | "))
      .filter((line) => line.replace(/[|\s]/g, "").length > 0);
    parts.push(`--- Sheet: ${sheetName} ---\n${lines.join("\n")}`);
  }

  return {
    chunks: chunkText(parts.join("\n\n")),
    images: [],
    pages: workbook.SheetNames.length,
    method: "xlsx",
  };
}

async function parseDocx(file: File): Promise<ParsedDocument> {
  const mammoth = await import("mammoth");
  const buffer = await file.arrayBuffer();
  const html = (await mammoth.convertToHtml({ arrayBuffer: buffer })).value;
  const container = document.createElement("div");
  container.innerHTML = html;

  const lines: string[] = [];
  container.querySelectorAll("table").forEach((table) => {
    table.querySelectorAll("tr").forEach((tr) => {
      const cells = [...tr.querySelectorAll("td,th")].map((td) =>
        (td.textContent ?? "").trim(),
      );
      if (cells.some(Boolean)) lines.push(cells.join(" | "));
    });
    lines.push("");
  });
  container.querySelectorAll("p,h1,h2,h3,h4").forEach((node) => {
    const text = (node.textContent ?? "").trim();
    if (text) lines.push(text);
  });

  return { chunks: chunkText(lines.join("\n")), images: [], pages: 1, method: "docx" };
}

export async function parseDocument(
  file: File,
  onProgress?: (message: string) => void,
): Promise<ParsedDocument> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return parsePdf(file, onProgress);
  if (name.endsWith(".xlsx") || name.endsWith(".xls")) return parseSpreadsheet(file);
  if (name.endsWith(".docx")) return parseDocx(file);
  throw new Error("Unsupported file type. Upload a PDF, XLSX, XLS or DOCX file.");
}
