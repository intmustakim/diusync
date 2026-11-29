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

  // 1. Official DIU Logo (exact 2515870 x 666750 EMUs from docx: 198pt x 52.5pt)
  if (logoBuffer) {
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 160, line: 259 },
        children: [
          new ImageRun({
            type: "png",
            data: new Uint8Array(logoBuffer),
            transformation: {
              width: 198,
              height: 52.5,
            },
          }),
        ],
      })
    );
  }

  // 2. Report Title (Exact 27pt Calibri normal weight from docx: sz=54, bold=false)
  docChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {
        before: 120,
        after: data.assignmentNo || data.assignmentTopic ? 80 : 160,
        line: 259,
      },
      children: [
        new TextRun({
          text: data.reportTitle || "Theory Assignment Report",
          font: "Calibri",
          size: 54, // 27pt
          bold: false,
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
                    size: 24, // 12pt matching docx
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                      size: 24,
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
                      size: 24,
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
        height: { value: 425, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            columnSpan: 6,
            width: { size: 9375, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: "Total obtained mark",
                    font: "Times New Roman",
                    size: 24,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1065, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            children: [new Paragraph({ children: [] })],
          }),
        ],
      })
    );

    // Comments
    rubricRows.push(
      new TableRow({
        height: { value: 1770, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: 2760, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: "Comments",
                    font: "Times New Roman",
                    size: 24,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            columnSpan: 6,
            width: { size: 7680, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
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

  // 4. Student & Course Information (Exact 1:1 docx formatting)
  docChildren.push(
    new Paragraph({
      spacing: { before: 200, after: 160, line: 259 },
      children: [
        new TextRun({
          text: `Semester: ${data.semester || "Summer 2026"}`,
          font: "Times New Roman",
          size: 36, // 18pt bold
          bold: true,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                    size: 24,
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
                      size: 24,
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
                      size: 24,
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
                      size: 24,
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
                      size: 24,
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
    // Single Student (Exact Word line spacing: 14pt = size 28)
    docChildren.push(
      new Paragraph({
        spacing: { after: 160, line: 259 },
        children: [
          new TextRun({
            text: "Student Name: ",
            font: "Times New Roman",
            size: 28, // 14pt bold
            bold: true,
          }),
          new TextRun({
            text: data.studentName || "",
            font: "Times New Roman",
            size: 28,
            bold: false,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 160, line: 259 },
        children: [
          new TextRun({
            text: "Student ID: ",
            font: "Times New Roman",
            size: 28,
            bold: true,
          }),
          new TextRun({
            text: data.studentId || "",
            font: "Times New Roman",
            size: 28,
            bold: false,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 160, line: 259 },
        children: [
          new TextRun({
            text: "Batch: ",
            font: "Times New Roman",
            size: 28,
            bold: true,
          }),
          new TextRun({
            text: (data.batch || "") + "\t\t\t\t",
            font: "Times New Roman",
            size: 28,
            bold: false,
          }),
          new TextRun({
            text: "Section: ",
            font: "Times New Roman",
            size: 28,
            bold: true,
          }),
          new TextRun({
            text: data.section || "",
            font: "Times New Roman",
            size: 28,
            bold: false,
          }),
        ],
      })
    );
  }

  // Course Details
  docChildren.push(
    new Paragraph({
      spacing: { after: 160, line: 259 },
      children: [
        new TextRun({
          text: "Course Code: ",
          font: "Times New Roman",
          size: 28,
          bold: true,
        }),
        new TextRun({
          text: (data.courseCode || "") + "\t\t\t",
          font: "Times New Roman",
          size: 28,
          bold: false,
        }),
        new TextRun({
          text: "Course Name: ",
          font: "Times New Roman",
          size: 28,
          bold: true,
        }),
        new TextRun({
          text: data.courseName || "",
          font: "Times New Roman",
          size: 28,
          bold: false,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160, line: 259 },
      children: [
        new TextRun({
          text: "Course Teacher Name: ",
          font: "Times New Roman",
          size: 28,
          bold: true,
        }),
        new TextRun({
          text: data.teacherName || "",
          font: "Times New Roman",
          size: 28,
          bold: false,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160, line: 259 },
      children: [
        new TextRun({
          text: "Designation: ",
          font: "Times New Roman",
          size: 28,
          bold: true,
        }),
        new TextRun({
          text: data.teacherDesignation || "",
          font: "Times New Roman",
          size: 28,
          bold: false,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160, line: 259 },
      children: [
        new TextRun({
          text: "Submission Date: ",
          font: "Times New Roman",
          size: 28,
          bold: true,
        }),
        new TextRun({
          text: data.submissionDate || "……. /……/…….",
          font: "Times New Roman",
          size: 28,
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

/**
 * Helper to create an unscaled, clean clone of the cover page sheet for 100% crisp,
 * distortion-free PDF and image rendering (eliminating any font collapse from viewport scale).
 */
function createUnscaledClone(element: HTMLElement): HTMLElement {
  const clone = element.cloneNode(true) as HTMLElement;
  clone.id = "pp-unscaled-export-clone";
  clone.style.position = "fixed";
  clone.style.left = "0";
  clone.style.top = "0";
  clone.style.width = "794px";
  clone.style.height = "1123px";
  clone.style.transform = "none";
  clone.style.boxShadow = "none";
  clone.style.border = "none";
  clone.style.outline = "none";
  clone.style.margin = "0";
  clone.style.background = "#ffffff";
  clone.style.zIndex = "99999";
  clone.style.pointerEvents = "none";
  clone.style.display = "block";
  clone.style.visibility = "visible";
  clone.style.opacity = "1";
  clone.style.overflow = "hidden";
  clone.style.boxSizing = "border-box";
  clone.style.setProperty("--u", "1.613821138211382px");

  // Convert inputs to plain spans inside clone for pixel-perfect PDF/image snapshot
  const origInputs = element.querySelectorAll<HTMLInputElement>("input, textarea");
  const cloneInputs = clone.querySelectorAll<HTMLInputElement>("input, textarea");
  for (let i = 0; i < cloneInputs.length; i++) {
    const origInput = origInputs[i];
    const cloneInput = cloneInputs[i];
    const val =
      (origInput ? origInput.value : cloneInput.value) ||
      (cloneInput.classList.contains("cp-sheet-input-date") || cloneInput.classList.contains("cp-sheet-input-title")
        ? cloneInput.placeholder
        : "") ||
      "";
    const span = document.createElement("span");
    span.className = "cp-sheet-val";
    span.textContent = val;
    span.style.fontFamily = "inherit";
    span.style.fontSize = "inherit";
    span.style.fontWeight = "inherit";
    span.style.lineHeight = "inherit";
    span.style.color = "#000000";
    span.style.whiteSpace = "pre";
    cloneInput.parentNode?.replaceChild(span, cloneInput);
  }

  document.body.appendChild(clone);
  return clone;
}

/**
 * Helper to ensure all web fonts and images inside the clone are fully decoded and ready
 * before html2canvas takes a snapshot.
 */
async function waitForCloneAssets(clone: HTMLElement): Promise<void> {
  if (typeof document !== "undefined" && (document as any).fonts?.ready) {
    await (document as any).fonts.ready;
  }
  const imgs = Array.from(clone.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalHeight !== 0) return Promise.resolve();
      return new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    })
  );
  await new Promise((r) => setTimeout(r, 60));
}

/**
 * Injects a temporary style element to prevent Tailwind CSS's `img { display: block }` reset
 * from corrupting html2canvas's internal FontMetrics baseline calculation (which requires
 * temporary inline <img> tags to align on the text baseline).
 */
function applyHtml2CanvasBaselineFix(): () => void {
  if (typeof document === "undefined") return () => {};
  const styleFix = document.createElement("style");
  styleFix.id = "h2c-baseline-fix";
  styleFix.textContent = `
    img { display: inline !important; }
    .cp-pp .logo, #pp-unscaled-export-clone .logo { display: block !important; }
  `;
  document.head.appendChild(styleFix);
  return () => {
    if (styleFix.parentNode) {
      styleFix.parentNode.removeChild(styleFix);
    }
  };
}

/**
 * Render cover page element to high-res A4 PDF bytes
 */
export async function generateCoverPdfBytes(element: HTMLElement): Promise<Uint8Array> {
  const clone = createUnscaledClone(element);
  const cleanupFix = applyHtml2CanvasBaselineFix();
  try {
    await waitForCloneAssets(clone);

    const canvas = await html2canvas(clone, {
      scale: 2.5,
      width: 794,
      height: 1123,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      windowWidth: 794,
      windowHeight: 1123,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.98);
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;
    const pageHeight = 297;
    pdf.addImage(imgData, "JPEG", 0, 0, pageWidth, pageHeight);
    const arrayBuffer = pdf.output("arraybuffer");
    return new Uint8Array(arrayBuffer);
  } finally {
    cleanupFix();
    if (clone.parentNode) {
      clone.parentNode.removeChild(clone);
    }
  }
}

/**
 * Generate and download Cover Page as high-res vector PDF (A4 format)
 */
export async function exportToPdf(
  element: HTMLElement,
  fileName = "DIU_Cover_Page.pdf"
): Promise<void> {
  const clone = createUnscaledClone(element);
  const cleanupFix = applyHtml2CanvasBaselineFix();
  try {
    await waitForCloneAssets(clone);

    const canvas = await html2canvas(clone, {
      scale: 2.5,
      width: 794,
      height: 1123,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      windowWidth: 794,
      windowHeight: 1123,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.98);
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;
    const pageHeight = 297;
    pdf.addImage(imgData, "JPEG", 0, 0, pageWidth, pageHeight);
    pdf.save(fileName);
  } finally {
    cleanupFix();
    if (clone.parentNode) {
      clone.parentNode.removeChild(clone);
    }
  }
}

/**
 * Generate and download Cover Page as High-Resolution JPG image
 */
export async function exportToImage(
  element: HTMLElement,
  fileName = "DIU_Cover_Page.jpg"
): Promise<void> {
  const clone = createUnscaledClone(element);
  const cleanupFix = applyHtml2CanvasBaselineFix();
  try {
    await waitForCloneAssets(clone);

    const canvas = await html2canvas(clone, {
      scale: 2.5,
      width: 794,
      height: 1123,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      windowWidth: 794,
      windowHeight: 1123,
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
  } finally {
    cleanupFix();
    if (clone.parentNode) {
      clone.parentNode.removeChild(clone);
    }
  }
}

/**
 * Trigger clean 1-page A4 physical printing
 */
export function triggerPrint(): void {
  window.print();
}
