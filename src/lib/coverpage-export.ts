import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  VerticalAlign,
  HeightRule,
  ImageRun,
} from "docx";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

export interface GroupMember {
  name: string;
  id: string;
  batch?: string;
  section?: string;
}

export interface RubricCriteria {
  label: string;
  maxMark: number;
}

export interface CoverPageData {
  reportTitle: string;
  assignmentNo?: string;
  assignmentTopic?: string;
  semester: string;
  studentName?: string;
  studentId?: string;
  batch?: string;
  section?: string;
  isGroupAssignment?: boolean;
  groupMembers?: GroupMember[];
  deptName?: string;
  courseCode?: string;
  courseName?: string;
  teacherName?: string;
  teacherDesignation?: string;
  submissionDate?: string;
  includeRubric?: boolean;
  rubricHeader?: string;
  rubricCriteria?: RubricCriteria[];
  rubricTotal?: number;
}

/**
 * Generate and download standard DIU Cover Page as an official Microsoft Word (.docx) document
 */
export async function exportToWord(data: CoverPageData): Promise<void> {
  const tableBorderBlack = {
    style: BorderStyle.SINGLE,
    size: 8, // ~1pt
    color: "000000",
  };

  const tableBorders = {
    top: tableBorderBlack,
    bottom: tableBorderBlack,
    left: tableBorderBlack,
    right: tableBorderBlack,
    insideHorizontal: tableBorderBlack,
    insideVertical: tableBorderBlack,
  };

  let logoBuffer: ArrayBuffer | null = null;
  try {
    const res = await fetch("/diu_coverpage_logo.png");
    if (res.ok) {
      logoBuffer = await res.arrayBuffer();
    }
  } catch (e) {
    console.warn("Could not load logo for Word export:", e);
  }

  const docChildren: any[] = [];

  // 1. Official DIU Logo
  if (logoBuffer) {
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 180, line: 240 },
        children: [
          new ImageRun({
            type: "png",
            data: new Uint8Array(logoBuffer),
            transformation: {
              width: 285,
              height: 75,
            },
          }),
        ],
      })
    );
  }

  // 2. Report Title (Prominent formal title: 30pt Calibri bold)
  docChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {
        before: 120,
        after: data.assignmentNo || data.assignmentTopic ? 80 : 160,
        line: 240,
      },
      children: [
        new TextRun({
          text: data.reportTitle || "Theory Assignment Report",
          font: "Calibri",
          size: 60, // 30pt
          bold: true,
          color: "000000",
        }),
      ],
    })
  );

  // Optional Assignment No & Topic
  if (data.assignmentNo) {
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 20, after: 40, line: 240 },
        children: [
          new TextRun({
            text: `Assignment No: ${data.assignmentNo}`,
            font: "Calibri",
            size: 26,
            bold: true,
            color: "000000",
          }),
        ],
      })
    );
  }

  if (data.assignmentTopic) {
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 20, after: 80, line: 240 },
        children: [
          new TextRun({
            text: `Topic: ${data.assignmentTopic}`,
            font: "Calibri",
            size: 24,
            bold: true,
            italics: true,
            color: "222222",
          }),
        ],
      })
    );
  }

  // 3. Rubric Evaluation Table (Exact 7-column Word Replica)
  if (data.includeRubric) {
    const defaultCriteria: RubricCriteria[] = data.rubricCriteria?.length
      ? data.rubricCriteria
      : [
          { label: "Level of Content", maxMark: 1 },
          { label: "Development", maxMark: 2 },
          { label: "Spelling & Grammar", maxMark: 1 },
          { label: "Formatting", maxMark: 1 },
        ];
    const totalMark =
      data.rubricTotal ??
      defaultCriteria.reduce((acc, c) => acc + (c.maxMark || 0), 0);

    const rubricRows = [
      // Row 0: Header
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 7,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: data.rubricHeader || "Only for the course Teacher",
                    font: "Calibri",
                    size: 26, // 13pt
                    bold: true,
                    color: "000000",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),

      // Row 1: Column Headings
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 2,
            width: { size: 3375, type: WidthType.DXA },
            children: [new Paragraph({ children: [] })],
          }),
          new TableCell({
            width: { size: 1740, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Needs Improvement",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1575, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Developing",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1365, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Sufficient",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1320, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Above Average",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1065, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Total Mark",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),

      // Row 2: Subheadings / Percentages
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 2,
            width: { size: 3375, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Allocate mark & Percentage",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1740, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "25%",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1575, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "50%",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1365, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "75%",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1320, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "100%",
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1065, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: String(totalMark),
                    font: "Times New Roman",
                    size: 19,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    // Criteria Rows
    defaultCriteria.forEach((crit) => {
      rubricRows.push(
        new TableRow({
          children: [
            new TableCell({
              width: { size: 2760, type: WidthType.DXA },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: crit.label,
                      font: "Times New Roman",
                      size: 21,
                      bold: true,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 615, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: String(crit.maxMark),
                      font: "Times New Roman",
                      size: 22,
                      bold: true,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 1740, type: WidthType.DXA },
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 1575, type: WidthType.DXA },
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 1365, type: WidthType.DXA },
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 1320, type: WidthType.DXA },
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 1065, type: WidthType.DXA },
              children: [new Paragraph({ children: [] })],
            }),
          ],
        })
      );
    });

    // Total Obtained Mark
    rubricRows.push(
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 6,
            width: { size: 9375, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: "Total obtained mark: ",
                    font: "Times New Roman",
                    size: 21,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1065, type: WidthType.DXA },
            children: [new Paragraph({ children: [] })],
          }),
        ],
      })
    );

    // Comments
    rubricRows.push(
      new TableRow({
        height: { value: 1100, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: 2760, type: WidthType.DXA },
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: "Comments: ",
                    font: "Times New Roman",
                    size: 21,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            columnSpan: 6,
            width: { size: 7680, type: WidthType.DXA },
            children: [new Paragraph({ children: [] })],
          }),
        ],
      })
    );

    docChildren.push(
      new Table({
        columnWidths: [2760, 615, 1740, 1575, 1365, 1320, 1065],
        borders: tableBorders,
        rows: rubricRows,
        width: { size: 10440, type: WidthType.DXA },
      })
    );
  }

  // 4. Student & Course Information (Exact 1:1 Word formatting)
  docChildren.push(
    new Paragraph({
      spacing: { before: 200, after: 120, line: 240 },
      children: [
        new TextRun({
          text: "Semester: ",
          font: "Times New Roman",
          size: 40, // 20pt
          bold: true,
        }),
        new TextRun({
          text: data.semester || "Fall 2026",
          font: "Times New Roman",
          size: 40,
          bold: false,
        }),
      ],
    })
  );

  // Group vs Single
  if (data.isGroupAssignment && data.groupMembers && data.groupMembers.length > 0) {
    const groupRows = [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 900, type: WidthType.DXA },
            shading: { fill: "F1F5F9" },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "SL",
                    font: "Times New Roman",
                    size: 22,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 4500, type: WidthType.DXA },
            shading: { fill: "F1F5F9" },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Student Name",
                    font: "Times New Roman",
                    size: 22,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2500, type: WidthType.DXA },
            shading: { fill: "F1F5F9" },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Student ID",
                    font: "Times New Roman",
                    size: 22,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2540, type: WidthType.DXA },
            shading: { fill: "F1F5F9" },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "Batch & Section",
                    font: "Times New Roman",
                    size: 22,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    data.groupMembers.forEach((m, idx) => {
      groupRows.push(
        new TableRow({
          children: [
            new TableCell({
              width: { size: 900, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: String(idx + 1),
                      font: "Times New Roman",
                      size: 22,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 4500, type: WidthType.DXA },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: m.name || "",
                      font: "Times New Roman",
                      size: 22,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2500, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: m.id || "",
                      font: "Times New Roman",
                      size: 22,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2540, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: `${m.batch || data.batch || ""} (${m.section || data.section || ""})`,
                      font: "Times New Roman",
                      size: 22,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );
    });

    docChildren.push(
      new Table({
        columnWidths: [900, 4500, 2500, 2540],
        borders: tableBorders,
        rows: groupRows,
        width: { size: 10440, type: WidthType.DXA },
      })
    );
    docChildren.push(
      new Paragraph({ spacing: { after: 120, line: 240 }, children: [] })
    );
  } else {
    // Single Student (Exact Word line spacing: 15pt = size 30)
    docChildren.push(
      new Paragraph({
        spacing: { after: 100, line: 240 },
        children: [
          new TextRun({
            text: "Student Name: ",
            font: "Times New Roman",
            size: 30, // 15pt
            bold: true,
          }),
          new TextRun({
            text: data.studentName || "",
            font: "Times New Roman",
            size: 30,
            bold: false,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 100, line: 240 },
        children: [
          new TextRun({
            text: "Student ID: ",
            font: "Times New Roman",
            size: 30,
            bold: true,
          }),
          new TextRun({
            text: data.studentId || "",
            font: "Times New Roman",
            size: 30,
            bold: false,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 100, line: 240 },
        children: [
          new TextRun({
            text: "Batch: ",
            font: "Times New Roman",
            size: 30,
            bold: true,
          }),
          new TextRun({
            text: (data.batch || "") + "       ",
            font: "Times New Roman",
            size: 30,
            bold: false,
          }),
          new TextRun({
            text: "Section: ",
            font: "Times New Roman",
            size: 30,
            bold: true,
          }),
          new TextRun({
            text: data.section || "",
            font: "Times New Roman",
            size: 30,
            bold: false,
          }),
        ],
      })
    );
  }

  // Course Details
  docChildren.push(
    new Paragraph({
      spacing: { after: 100, line: 240 },
      children: [
        new TextRun({
          text: "Course Code: ",
          font: "Times New Roman",
          size: 30,
          bold: true,
        }),
        new TextRun({
          text: (data.courseCode || "") + "       ",
          font: "Times New Roman",
          size: 30,
          bold: false,
        }),
        new TextRun({
          text: "Course Name: ",
          font: "Times New Roman",
          size: 30,
          bold: true,
        }),
        new TextRun({
          text: data.courseName || "",
          font: "Times New Roman",
          size: 30,
          bold: false,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 100, line: 240 },
      children: [
        new TextRun({
          text: "Course Teacher Name: ",
          font: "Times New Roman",
          size: 30,
          bold: true,
        }),
        new TextRun({
          text: data.teacherName || "",
          font: "Times New Roman",
          size: 30,
          bold: false,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 100, line: 240 },
      children: [
        new TextRun({
          text: "Designation: ",
          font: "Times New Roman",
          size: 30,
          bold: true,
        }),
        new TextRun({
          text: data.teacherDesignation || "",
          font: "Times New Roman",
          size: 30,
          bold: false,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 120, line: 240 },
      children: [
        new TextRun({
          text: "Submission Date: ",
          font: "Times New Roman",
          size: 30,
          bold: true,
        }),
        new TextRun({
          text: data.submissionDate || "……. /……/…….",
          font: "Times New Roman",
          size: 30,
          bold: false,
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440, // 1 inch
              bottom: 1440,
              left: 1440,
              right: 1440,
            },
          },
        },
        children: docChildren,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const cleanTitle = (
    data.courseCode ||
    data.reportTitle ||
    "DIU_Assignment_Coverpage"
  ).replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `${cleanTitle}_Coverpage.docx`;

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

export interface PdfExportOptions {
  fileName?: string;
  attachedPdfBytes?: ArrayBuffer | null;
  removeScannerWatermark?: boolean;
  watermarkStripHeight?: number; // default: 32 (pt)
  addDiusyncWatermark?: boolean; // default: true
  watermarkText?: string; // default: "edited form DIUSync.com/coverpage"
}

/**
 * Generate and download Cover Page as high-res vector PDF (A4 format).
 * Supports automatic live merging with attached assignment PDFs,
 * CamScanner watermark removal, and custom DIUSync footer watermark.
 */
export async function exportToPdf(
  element: HTMLElement,
  optionsOrFileName: string | PdfExportOptions = "DIU_Cover_Page.pdf"
): Promise<{ success: boolean; totalPages: number }> {
  const options: PdfExportOptions =
    typeof optionsOrFileName === "string"
      ? { fileName: optionsOrFileName }
      : optionsOrFileName;

  const fileName = options.fileName || "DIU_Cover_Page.pdf";
  const watermarkText = options.watermarkText || "edited form DIUSync.com/coverpage";
  const stripHeight = options.watermarkStripHeight ?? 32;

  // 1. Render Cover Page element into canvas at 2.5x high resolution
  const canvas = await html2canvas(element, {
    scale: 2.5,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
  });

  const imgData = canvas.toDataURL("image/jpeg", 0.98);
  const coverPdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // A4 is 210mm x 297mm
  coverPdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
  const coverArrayBuffer = coverPdf.output("arraybuffer");

  // 2. Load into PDFDocument to stamp watermark and merge if attached
  const coverDoc = await PDFDocument.load(coverArrayBuffer);
  const helveticaFont = await coverDoc.embedFont(StandardFonts.Helvetica);

  if (!options.attachedPdfBytes) {
    // Single Cover Page: stamp the DIUSync footer watermark
    if (options.addDiusyncWatermark !== false) {
      const page = coverDoc.getPages()[0];
      const textWidth = helveticaFont.widthOfTextAtSize(watermarkText, 7.5);
      page.drawText(watermarkText, {
        x: (page.getWidth() - textWidth) / 2,
        y: 8,
        size: 7.5,
        font: helveticaFont,
        color: rgb(0.55, 0.58, 0.62),
      });
    }

    const finalBytes = await coverDoc.save();
    downloadBlob(new Blob([finalBytes as BlobPart], { type: "application/pdf" }), fileName);
    return { success: true, totalPages: 1 };
  }

  // 3. Merging with user's attached assignment PDF
  const userDoc = await PDFDocument.load(options.attachedPdfBytes, { ignoreEncryption: true });
  const mergedDoc = await PDFDocument.create();
  const mergedHelvetica = await mergedDoc.embedFont(StandardFonts.Helvetica);

  // Copy Page 1: Cover Page
  const [coverPage] = await mergedDoc.copyPages(coverDoc, [0]);
  if (options.addDiusyncWatermark !== false) {
    const textWidth = mergedHelvetica.widthOfTextAtSize(watermarkText, 7.5);
    coverPage.drawText(watermarkText, {
      x: (coverPage.getWidth() - textWidth) / 2,
      y: 8,
      size: 7.5,
      font: mergedHelvetica,
      color: rgb(0.55, 0.58, 0.62),
    });
  }
  mergedDoc.addPage(coverPage);

  // Copy Pages 2+: Attached Assignment PDF
  const userPages = await mergedDoc.copyPages(userDoc, userDoc.getPageIndices());
  const userWatermarkWidth = mergedHelvetica.widthOfTextAtSize(watermarkText, 7.5);

  userPages.forEach((p) => {
    const w = p.getWidth();
    const h = p.getHeight();

    // Remove scanner watermark (CamScanner / TapScanner) if enabled
    if (options.removeScannerWatermark) {
      p.drawRectangle({
        x: 0,
        y: 0,
        width: w,
        height: stripHeight,
        color: rgb(1, 1, 1), // pure white rectangle covers the watermark
      });
    }

    // Add subtle DIUSync watermark on footer
    if (options.addDiusyncWatermark !== false) {
      p.drawText(watermarkText, {
        x: (w - userWatermarkWidth) / 2,
        y: 7,
        size: 7.5,
        font: mergedHelvetica,
        color: rgb(0.55, 0.58, 0.62),
      });
    }

    mergedDoc.addPage(p);
  });

  const mergedBytes = await mergedDoc.save();
  const totalPages = mergedDoc.getPageCount();
  downloadBlob(new Blob([mergedBytes as BlobPart], { type: "application/pdf" }), fileName);
  return { success: true, totalPages };
}

function downloadBlob(blob: Blob, fileName: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

/**
 * Generate and download Cover Page as High-Resolution JPG image
 */
export async function exportToImage(
  element: HTMLElement,
  fileName = "DIU_Cover_Page.jpg"
): Promise<void> {
  const canvas = await html2canvas(element, {
    scale: 2.5,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
  });

  const dataUrl = canvas.toDataURL("image/jpeg", 0.98);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Trigger clean 1-page A4 physical printing
 */
export function triggerPrint(): void {
  window.print();
}
