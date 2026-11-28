import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

export interface MergePdfOptions {
  coverPdfBytes: Uint8Array;
  attachedPdfBytes?: Uint8Array;
  attachedPdfBytesList?: Uint8Array[];
  watermarkText?: string;
}

/**
 * Merges a generated Cover Page (Page 1) with one or more attached student Assignment PDFs (Pages 2..N)
 * and stamps an elegant watermark: "Edited By DIUSync.com/coverpage" on the cover page footer.
 */
export async function mergeCoverWithPdf({
  coverPdfBytes,
  attachedPdfBytes,
  attachedPdfBytesList,
  watermarkText = "Edited By DIUSync.com/coverpage",
}: MergePdfOptions): Promise<Uint8Array> {
  const mergedDoc = await PDFDocument.create();

  // 1. Load cover page document & copy page 0
  const coverDoc = await PDFDocument.load(coverPdfBytes);
  const [coverPage] = await mergedDoc.copyPages(coverDoc, [0]);
  mergedDoc.addPage(coverPage);

  // 2. Prepare list of all attached documents
  const bytesList: Uint8Array[] = [];
  if (attachedPdfBytesList && attachedPdfBytesList.length > 0) {
    bytesList.push(...attachedPdfBytesList);
  } else if (attachedPdfBytes) {
    bytesList.push(attachedPdfBytes);
  }

  // 3. Load all attached PDFs & copy all their pages in order
  for (const pdfBytes of bytesList) {
    try {
      const userDoc = await PDFDocument.load(pdfBytes);
      const userPageIndices = userDoc.getPageIndices();
      const copiedPages = await mergedDoc.copyPages(userDoc, userPageIndices);
      for (const page of copiedPages) {
        mergedDoc.addPage(page);
      }
    } catch (err) {
      console.warn("Could not merge an attached PDF document:", err);
    }
  }

  // 4. Add official discrete watermark on Cover Page (Page 1) and attached pages
  if (watermarkText) {
    const helvetica = await mergedDoc.embedFont(StandardFonts.Helvetica);
    const pages = mergedDoc.getPages();

    // Page 1 (Cover Page): Centered footer watermark
    const firstPage = pages[0];
    const { width: p1Width } = firstPage.getSize();
    const p1TextSize = 8.5;
    const p1TextWidth = helvetica.widthOfTextAtSize(watermarkText, p1TextSize);
    firstPage.drawText(watermarkText, {
      x: (p1Width - p1TextWidth) / 2,
      y: 16,
      size: p1TextSize,
      font: helvetica,
      color: rgb(0.42, 0.45, 0.5),
    });

    // Pages 2..N (Attached Assignment): Discrete watermark at bottom right
    for (let i = 1; i < pages.length; i++) {
      const page = pages[i];
      const { width } = page.getSize();
      const subTextSize = 7.5;
      const subTextWidth = helvetica.widthOfTextAtSize(watermarkText, subTextSize);
      page.drawText(watermarkText, {
        x: width - subTextWidth - 20,
        y: 10,
        size: subTextSize,
        font: helvetica,
        color: rgb(0.5, 0.53, 0.58),
      });
    }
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
