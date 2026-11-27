import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

export interface MergePdfOptions {
  coverPdfBytes: Uint8Array;
  attachedPdfBytes: Uint8Array;
  watermarkText?: string;
}

/**
 * Merges a generated Cover Page (Page 1) with an attached student Assignment PDF (Pages 2..N)
 * and stamps an elegant watermark: "Edited By DIUSync.com/coverpage" on the cover page footer.
 */
export async function mergeCoverWithPdf({
  coverPdfBytes,
  attachedPdfBytes,
  watermarkText = "Edited By DIUSync.com/coverpage",
}: MergePdfOptions): Promise<Uint8Array> {
  const mergedDoc = await PDFDocument.create();

  // 1. Load cover page document & copy page 0
  const coverDoc = await PDFDocument.load(coverPdfBytes);
  const [coverPage] = await mergedDoc.copyPages(coverDoc, [0]);
  mergedDoc.addPage(coverPage);

  // 2. Load attached student assignment PDF & copy all pages
  const userDoc = await PDFDocument.load(attachedPdfBytes);
  const userPageIndices = userDoc.getPageIndices();
  const copiedPages = await mergedDoc.copyPages(userDoc, userPageIndices);
  for (const page of copiedPages) {
    mergedDoc.addPage(page);
  }

  // 3. Add official discrete watermark on Cover Page (Page 1)
  if (watermarkText) {
    const helvetica = await mergedDoc.embedFont(StandardFonts.Helvetica);
    const pages = mergedDoc.getPages();
    const firstPage = pages[0];
    const { width } = firstPage.getSize();
    const textSize = 8.5;
    const textWidth = helvetica.widthOfTextAtSize(watermarkText, textSize);

    firstPage.drawText(watermarkText, {
      x: (width - textWidth) / 2,
      y: 16,
      size: textSize,
      font: helvetica,
      color: rgb(0.42, 0.45, 0.5),
    });
  }

  return await mergedDoc.save();
}

/**
 * Extracts page count and basic metadata from PDF bytes
 */
export async function getPdfPageCount(pdfBytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(pdfBytes);
  return doc.getPageCount();
}

/**
 * Triggers client-side browser download of raw PDF bytes
 */
export function downloadPdfBytes(bytes: Uint8Array, fileName: string): void {
  const blob = new Blob([bytes as any], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
