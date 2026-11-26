import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

export interface MergePdfOptions {
  removeCamScanner?: boolean;
  watermarkText?: string;
  camScannerHeight?: number;
}

/**
 * Read page count from a PDF ArrayBuffer
 */
export async function getPdfPageCount(pdfBytes: ArrayBuffer): Promise<number> {
  try {
    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    return doc.getPageCount();
  } catch (err) {
    console.warn("Could not read PDF page count:", err);
    return 1;
  }
}

/**
 * Merge an in-memory generated Cover Page with an uploaded Assignment PDF,
 * optionally masking CamScanner watermarks and stamping official DIUSync footer watermark.
 */
export async function mergeCoverWithAssignmentPdf(
  coverPdfBytes: ArrayBuffer,
  attachedPdfBytes: ArrayBuffer,
  options: MergePdfOptions = {}
): Promise<Uint8Array> {
  const {
    removeCamScanner = true,
    watermarkText = "edited form DIUSync.com/coverpage",
    camScannerHeight = 38,
  } = options;

  // 1. Load cover page PDF
  const mergedDoc = await PDFDocument.load(coverPdfBytes, { ignoreEncryption: true });

  // 2. Load attached assignment PDF
  const attachedDoc = await PDFDocument.load(attachedPdfBytes, { ignoreEncryption: true });

  // 3. Copy all pages from attached document
  const copiedPages = await mergedDoc.copyPages(
    attachedDoc,
    attachedDoc.getPageIndices()
  );

  const font = await mergedDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = 7.5;

  // 4. Process each attached assignment page
  for (const page of copiedPages) {
    const { width } = page.getSize();

    // Mask CamScanner watermark banner at the bottom
    if (removeCamScanner) {
      page.drawRectangle({
        x: 0,
        y: 0,
        width,
        height: camScannerHeight,
        color: rgb(1, 1, 1),
      });
    }

    // Add subtle official DIUSync footer watermark
    if (watermarkText) {
      const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
      page.drawText(watermarkText, {
        x: (width - textWidth) / 2,
        y: 12,
        size: fontSize,
        font,
        color: rgb(0.42, 0.48, 0.54),
      });
    }

    mergedDoc.addPage(page);
  }

  // 5. Add watermark to Cover Page (Page 1) as well
  if (watermarkText && mergedDoc.getPageCount() > 0) {
    const coverPage = mergedDoc.getPage(0);
    const { width } = coverPage.getSize();
    const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
    coverPage.drawText(watermarkText, {
      x: (width - textWidth) / 2,
      y: 14,
      size: fontSize,
      font,
      color: rgb(0.45, 0.5, 0.55),
    });
  }

  return await mergedDoc.save();
}

/**
 * Stamp watermark on a single or multi-page PDF document
 */
export async function stampWatermarkOnPdf(
  pdfBytes: ArrayBuffer,
  watermarkText = "edited form DIUSync.com/coverpage"
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontSize = 7.5;
  const pageCount = doc.getPageCount();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.getPage(i);
    const { width } = page.getSize();
    const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
    page.drawText(watermarkText, {
      x: (width - textWidth) / 2,
      y: 12,
      size: fontSize,
      font,
      color: rgb(0.42, 0.48, 0.54),
    });
  }
  return await doc.save();
}

/**
 * Trigger client-side browser download for a Uint8Array PDF
 */
export function downloadPdfBytes(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
