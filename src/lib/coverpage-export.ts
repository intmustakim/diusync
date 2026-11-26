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
  ImageRun,
  HeightRule,
} from "docx";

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
  isGroupAssignment: boolean;
  studentName: string;
  studentId: string;
  batch: string;
  section: string;
  groupMembers: GroupMember[];
  departmentName: string;
  courseCode: string;
  courseName: string;
  teacherName: string;
  teacherDesignation: string;
  submissionDate: string;
  includeRubric: boolean;
  rubricTotal?: number;
  rubricCriteria?: RubricCriteria[];
}

export async function exportToWord(data: CoverPageData): Promise<void> {
  const borderSingle = {
    style: BorderStyle.SINGLE,
    size: 4, // 0.5 pt
    color: "000000",
  };

  const tableBorders = {
    top: borderSingle,
    bottom: borderSingle,
    left: borderSingle,
    right: borderSingle,
    insideHorizontal: borderSingle,
    insideVertical: borderSingle,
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

  // 1. DIU Logo
  if (logoBuffer) {
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 160, line: 240 },
        children: [
          new ImageRun({
            type: "png",
            data: new Uint8Array(logoBuffer),
            transformation: {
              width: 264,
              height: 70,
            },
          }),
        ],
      })
    );
  }

  // 2. Report Title
  docChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {
        before: 80,
        after: data.assignmentNo || data.assignmentTopic ? 60 : 140,
        line: 240,
      },
      children: [
        new TextRun({
          text: data.reportTitle || "Theory Assignment Report",
          font: "Calibri",
          size: 52, // 26pt
          bold: false,
          color: "000000",
        }),
      ],
    })
  );

  // Assignment No & Topic
  if (data.assignmentNo) {
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 20, after: 40, line: 240 },
        children: [
          new TextRun({
            text: `Assignment No: ${data.assignmentNo}`,
            font: "Calibri",
            size: 26, // 13pt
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
            size: 24, // 12pt
            bold: true,
            italics: true,
            color: "222222",
          }),
        ],
      })
    );
  }

  // 3. Rubric Evaluation Table
  if (data.includeRubric) {
    const defaultCriteria: RubricCriteria[] = data.rubricCriteria?.length
      ? data.rubricCriteria
      : [
          { label: "Level of Content", maxMark: 1 },
          { label: "Development", maxMark: 2 },
          { label: "Spelling & Grammar", maxMark: 1 },
          { label: "Organisation and Formatting", maxMark: 1 },
        ];
    const totalMark = data.rubricTotal ?? defaultCriteria.reduce((acc, c) => acc + (c.maxMark || 0), 0);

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
                    text: "Only for the course Teacher",
                    font: "Calibri",
                    size: 26,
                    bold: true,
                    color: "000000",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),

      // Row 1: Columns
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
                children: [new TextRun({ text: "Needs Improvement", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1575, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "Developing", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1365, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "Sufficient", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1320, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "Above Average", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1065, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "Total Mark", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
        ],
      }),

      // Row 2: Percentage / Allocate
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 2,
            width: { size: 3375, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "Allocate mark & Percentage", font: "Times New Roman", size: 20, bold: true }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1740, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "25%", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1575, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "50%", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1365, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "75%", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1320, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "100%", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1065, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: String(totalMark), font: "Times New Roman", size: 20, bold: true })],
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
                  children: [new TextRun({ text: crit.label, font: "Times New Roman", size: 20, bold: true })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 615, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: String(crit.maxMark), font: "Times New Roman", size: 20, bold: true })],
                }),
              ],
            }),
            new TableCell({ width: { size: 1740, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] }),
            new TableCell({ width: { size: 1575, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] }),
            new TableCell({ width: { size: 1365, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] }),
            new TableCell({ width: { size: 1320, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] }),
            new TableCell({ width: { size: 1065, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] }),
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
                  new TextRun({ text: "Total obtained mark: ", font: "Times New Roman", size: 20, bold: true }),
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
        height: { value: 900, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: 2760, type: WidthType.DXA },
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Comments: ", font: "Times New Roman", size: 20, bold: true })],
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

  // 4. Student & Course Information
  docChildren.push(
    new Paragraph({
      spacing: { before: 180, after: 100, line: 240 },
      children: [
        new TextRun({ text: "Semester: ", font: "Times New Roman", size: 26, bold: true }),
        new TextRun({ text: data.semester || "Fall 2026", font: "Times New Roman", size: 26, bold: false }),
      ],
    })
  );

  // Group vs Single
  if (data.isGroupAssignment && data.groupMembers?.length > 0) {
    const groupRows = [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 900, type: WidthType.DXA },
            shading: { fill: "F1F5F9" },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "SL", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 4500, type: WidthType.DXA },
            shading: { fill: "F1F5F9" },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "Student Name", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2500, type: WidthType.DXA },
            shading: { fill: "F1F5F9" },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "Student ID", font: "Times New Roman", size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2540, type: WidthType.DXA },
            shading: { fill: "F1F5F9" },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "Batch & Section", font: "Times New Roman", size: 20, bold: true })],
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
                  children: [new TextRun({ text: String(idx + 1), font: "Times New Roman", size: 20 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 4500, type: WidthType.DXA },
              children: [
                new Paragraph({ children: [new TextRun({ text: m.name || "", font: "Times New Roman", size: 20 })] }),
              ],
            }),
            new TableCell({
              width: { size: 2500, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: m.id || "", font: "Times New Roman", size: 20 })],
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
                      text: `${m.batch || data.batch} (${m.section || data.section})`,
                      font: "Times New Roman",
                      size: 20,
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
    docChildren.push(new Paragraph({ spacing: { after: 100, line: 240 }, children: [] }));
  } else {
    docChildren.push(
      new Paragraph({
        spacing: { after: 80, line: 240 },
        children: [
          new TextRun({ text: "Student Name: ", font: "Times New Roman", size: 24, bold: true }),
          new TextRun({ text: data.studentName || "....................................................", font: "Times New Roman", size: 24 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80, line: 240 },
        children: [
          new TextRun({ text: "Student ID: ", font: "Times New Roman", size: 24, bold: true }),
          new TextRun({ text: data.studentId || "....................................................", font: "Times New Roman", size: 24 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80, line: 240 },
        children: [
          new TextRun({ text: "Batch: ", font: "Times New Roman", size: 24, bold: true }),
          new TextRun({ text: (data.batch || "............") + "       ", font: "Times New Roman", size: 24 }),
          new TextRun({ text: "Section: ", font: "Times New Roman", size: 24, bold: true }),
          new TextRun({ text: data.section || "............", font: "Times New Roman", size: 24 }),
        ],
      })
    );
  }

  // Course Details
  docChildren.push(
    new Paragraph({
      spacing: { after: 80, line: 240 },
      children: [
        new TextRun({ text: "Course Code: ", font: "Times New Roman", size: 24, bold: true }),
        new TextRun({ text: (data.courseCode || "............") + "       ", font: "Times New Roman", size: 24 }),
        new TextRun({ text: "Course Name: ", font: "Times New Roman", size: 24, bold: true }),
        new TextRun({ text: data.courseName || "....................................................", font: "Times New Roman", size: 24 }),
      ],
    }),
    new Paragraph({
      spacing: { after: 80, line: 240 },
      children: [
        new TextRun({ text: "Course Teacher Name: ", font: "Times New Roman", size: 24, bold: true }),
        new TextRun({ text: data.teacherName || "....................................................", font: "Times New Roman", size: 24 }),
      ],
    }),
    new Paragraph({
      spacing: { after: 80, line: 240 },
      children: [
        new TextRun({ text: "Designation: ", font: "Times New Roman", size: 24, bold: true }),
        new TextRun({ text: data.teacherDesignation || "....................................................", font: "Times New Roman", size: 24 }),
      ],
    }),
    new Paragraph({
      spacing: { after: 120, line: 240 },
      children: [
        new TextRun({ text: "Submission Date: ", font: "Times New Roman", size: 24, bold: true }),
        new TextRun({ text: data.submissionDate || "....... / ....... / 2026", font: "Times New Roman", size: 24 }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720, // 0.5 inch
              bottom: 720,
              left: 1080, // 0.75 inch
              right: 1080,
            },
          },
        },
        children: docChildren,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const link = document.createElement("a");
  const filename = `DIU_CoverPage_${(data.courseCode || "Assignment").replace(/[^a-zA-Z0-9]/g, "_")}.docx`;
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function exportToPdf(paperElement: HTMLElement, filename = "DIU_CoverPage.pdf"): Promise<void> {
  const html2canvas = (await import("html2canvas")).default;
  const { jsPDF } = await import("jspdf");

  const canvas = await html2canvas(paperElement, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
  });

  const imgData = canvas.toDataURL("image/jpeg", 0.95);
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
  pdf.save(filename);
}

export async function exportToImage(paperElement: HTMLElement, filename = "DIU_CoverPage.jpg"): Promise<void> {
  const html2canvas = (await import("html2canvas")).default;

  const canvas = await html2canvas(paperElement, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
  });

  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/jpeg", 0.95);
  link.click();
}

export function triggerPrint(): void {
  window.print();
}
