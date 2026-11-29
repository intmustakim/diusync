import { ImageResponse } from "next/og";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";
export const alt = "DIU Cover Page Studio - Official Assignment & Lab Report Generator";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function CoverPageOgImage() {
  let logoBase64 = "";
  try {
    const logoPath = path.join(process.cwd(), "public", "diu_official_logo.png");
    if (fs.existsSync(logoPath)) {
      const buffer = fs.readFileSync(logoPath);
      logoBase64 = `data:image/png;base64,${buffer.toString("base64")}`;
    }
  } catch (e) {
    console.error("Could not load logo for OG image:", e);
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#070a12",
          backgroundImage:
            "radial-gradient(circle at 15% 20%, rgba(14, 165, 233, 0.18) 0%, transparent 45%), radial-gradient(circle at 85% 80%, rgba(16, 185, 129, 0.15) 0%, transparent 50%)",
          padding: "50px 60px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Subtle grid pattern background */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage:
              "linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            opacity: 0.6,
          }}
        />

        {/* Left Column: Brand & Copy */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "620px",
          }}
        >
          {/* Badge */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "rgba(16, 185, 129, 0.15)",
                border: "1px solid rgba(16, 185, 129, 0.35)",
                borderRadius: "999px",
                padding: "6px 14px",
                color: "#10b981",
                fontSize: "13px",
                fontWeight: 700,
                letterSpacing: "0.5px",
                textTransform: "uppercase",
              }}
            >
              DIU Sync Official Tool
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "rgba(14, 165, 233, 0.15)",
                border: "1px solid rgba(14, 165, 233, 0.35)",
                borderRadius: "999px",
                padding: "6px 14px",
                color: "#38bdf8",
                fontSize: "13px",
                fontWeight: 700,
              }}
            >
              100% Free for Students
            </div>
          </div>

          {/* Title */}
          <div
            style={{
              fontSize: "52px",
              fontWeight: 800,
              color: "#ffffff",
              lineHeight: 1.1,
              letterSpacing: "-1px",
              marginBottom: "16px",
            }}
          >
            Cover Page Studio
          </div>

          {/* Subtitle */}
          <div
            style={{
              fontSize: "20px",
              color: "#94a3b8",
              lineHeight: 1.45,
              marginBottom: "32px",
            }}
          >
            Generate official Daffodil International University cover pages for theory assignments, lab reports & projects in seconds.
          </div>

          {/* Feature Badges Grid */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "36px",
            }}
          >
            {[
              "📄 Official DIU Format",
              "⚡ 1-Click PDF Download",
              "📝 Word (.docx) Export",
              "🖨️ Direct A4 Print",
              "📎 Multi-PDF Merger",
              "✍️ Interactive Sheet Editing",
            ].map((feat, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "10px",
                  padding: "8px 14px",
                  color: "#e2e8f0",
                  fontSize: "14px",
                  fontWeight: 600,
                }}
              >
                {feat}
              </div>
            ))}
          </div>

          {/* Platform Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              color: "#64748b",
              fontSize: "15px",
              fontWeight: 600,
            }}
          >
            <span>diusync.com/coverpage</span>
            <span>•</span>
            <span style={{ color: "#10b981" }}>Live & Ready to Print</span>
          </div>
        </div>

        {/* Right Column: Stylized Document Mockup */}
        <div
          style={{
            display: "flex",
            position: "relative",
            width: "380px",
            height: "530px",
            backgroundColor: "#ffffff",
            borderRadius: "8px",
            boxShadow:
              "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.15), 0 0 40px rgba(14, 165, 233, 0.2)",
            padding: "24px 22px",
            flexDirection: "column",
            transform: "rotate(-2deg)",
          }}
        >
          {/* Logo on Paper */}
          {logoBase64 && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginBottom: "10px",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoBase64}
                alt="DIU"
                style={{
                  width: "180px",
                  height: "48px",
                  objectFit: "contain",
                }}
              />
            </div>
          )}

          {/* Document Title */}
          <div
            style={{
              textAlign: "center",
              fontSize: "18px",
              fontWeight: 700,
              fontFamily: "serif",
              color: "#000000",
              marginBottom: "12px",
            }}
          >
            Theory Assignment Report
          </div>

          {/* Rubric Table Mockup */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "100%",
              border: "1px solid #000000",
              fontSize: "9px",
              fontFamily: "serif",
              marginBottom: "16px",
            }}
          >
            {/* Header row */}
            <div
              style={{
                display: "flex",
                borderBottom: "1px solid #000000",
                backgroundColor: "#f8fafc",
                fontWeight: 700,
                textAlign: "center",
              }}
            >
              <div style={{ flex: 3, padding: "3px 4px", borderRight: "1px solid #000" }}>Criteria</div>
              <div style={{ flex: 1, padding: "3px 4px", borderRight: "1px solid #000" }}>Mark</div>
              <div style={{ flex: 1.5, padding: "3px 4px", borderRight: "1px solid #000" }}>25%</div>
              <div style={{ flex: 1.5, padding: "3px 4px", borderRight: "1px solid #000" }}>50%</div>
              <div style={{ flex: 1.5, padding: "3px 4px" }}>100%</div>
            </div>
            {/* 3 Sample criteria rows */}
            {[
              ["Level of Content", "1"],
              ["Development", "2"],
              ["Spelling & Grammar", "1"],
              ["Organisation & Formatting", "1"],
            ].map(([label, mark], i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  borderBottom: i < 3 ? "1px solid #000000" : "none",
                  fontSize: "8.5px",
                }}
              >
                <div style={{ flex: 3, padding: "2.5px 4px", borderRight: "1px solid #000", fontWeight: 700 }}>
                  {label}
                </div>
                <div style={{ flex: 1, padding: "2.5px 4px", borderRight: "1px solid #000", textAlign: "center" }}>
                  {mark}
                </div>
                <div style={{ flex: 1.5, borderRight: "1px solid #000" }} />
                <div style={{ flex: 1.5, borderRight: "1px solid #000" }} />
                <div style={{ flex: 1.5 }} />
              </div>
            ))}
          </div>

          {/* Metadata Section */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "10.5px",
              fontFamily: "serif",
              color: "#000000",
              fontWeight: 700,
            }}
          >
            <div style={{ fontSize: "12px", marginBottom: "2px" }}>Semester: Fall 2026</div>
            <div>Student Name: Mustakim Nur Salin</div>
            <div>Student ID: 221-35-5429</div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Batch: 54th</span>
              <span>Section: A</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Course Code: SWE 312</span>
              <span>Software Architecture</span>
            </div>
            <div>Course Teacher: Dr. Imran Mahmud</div>
            <div>Designation: Professor & Head</div>
            <div>Submission Date: 29 November, 2026</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
