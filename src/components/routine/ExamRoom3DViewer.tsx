"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  MapPin,
  Eye,
  Grid3X3,
  Maximize2,
  Minimize2,
  Share2,
  Check,
  DoorOpen,
  RotateCcw,
} from "lucide-react";
import type { ExamRoomDetail } from "./ExamRoomColumnsModal";

type SubMode = "3d" | "mine" | "pov" | "plan";

interface ExamRoom3DViewerProps {
  room: ExamRoomDetail;
  courseName: string;
  courseCode?: string;
  sectionLabel: string;
  teacherCode?: string;
  dateStr?: string;
  timeStr?: string;
}

interface Face3D {
  v: number[][];
  n: number[];
  fill: string;
  layer: number;
  alpha: number;
  tag?: { c: number; r: number; me: boolean; cx: boolean };
  dim?: boolean;
  c: number[];
  top?: boolean;
}

interface CamState {
  fp: number;
  tx: number;
  ty: number;
  tz: number;
  yaw: number;
  pitch: number;
  dist: number;
  f: number;
  ex: number;
  ey: number;
  ez: number;
}

function detectDarkMode(): boolean {
  if (typeof document === "undefined") return true;
  const root = document.documentElement;
  if (root.dataset.theme === "light" || root.classList.contains("light")) return false;
  if (root.dataset.theme === "dark" || root.classList.contains("dark")) return true;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true;
}

export default function ExamRoom3DViewer({
  room,
  courseName,
  courseCode,
  sectionLabel,
  teacherCode,
  dateStr,
  timeStr,
}: ExamRoom3DViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewWrapRef = useRef<HTMLDivElement | null>(null);

  const [sub, setSub] = useState<SubMode>("3d");
  const [expanded, setExpanded] = useState(false);
  const [selectedCell, setSelectedCell] = useState<string | null>(null);
  const [infoHeadline, setInfoHeadline] = useState("Your columns are highlighted in teal & amber");
  const [copiedToast, setCopiedToast] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => detectDarkMode());

  // Listen for Light / Dark theme changes in real time
  useEffect(() => {
    const sync = () => setIsDark(detectDarkMode());
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", sync);
    return () => {
      obs.disconnect();
      mq?.removeEventListener?.("change", sync);
    };
  }, []);

  // Derive columns map and grid dimensions from real room data
  const roomConfig = useMemo(() => {
    const colSeats: Record<number, number> = {};
    for (const c of room.columns) {
      colSeats[c.col] = (colSeats[c.col] || 0) + c.seats;
    }
    const mineCols = Object.keys(colSeats)
      .map(Number)
      .filter((c) => colSeats[c] > 0)
      .sort((a, b) => a - b);

    const maxColInData = mineCols.length > 0 ? Math.max(...mineCols) : 4;
    const cols = Math.max(6, maxColInData % 2 === 1 ? maxColInData + 1 : maxColInData);
    const maxSeats = mineCols.length > 0 ? Math.max(...mineCols.map((c) => colSeats[c])) : 4;
    const rows = Math.min(8, Math.max(4, maxSeats || 4));

    return { cols, rows, mineCols, colSeats };
  }, [room]);

  const cellInfoText = (key: string) => {
    const [cStr, rStr] = key.split("-");
    const c = Number(cStr);
    const r = Number(rStr);
    const n = roomConfig.colSeats[c] || 0;
    if (n && r <= n) {
      return `Your seat · Col ${c} · Row ${r} · ${sectionLabel}${
        teacherCode ? ` (${teacherCode})` : ""
      }`;
    }
    if (n) {
      return `Col ${c} · Row ${r} · Free in your column`;
    }
    return `Other section · Col ${c} · Row ${r}`;
  };

  // Reset state when room changes
  useEffect(() => {
    setSelectedCell(null);
    setSub("3d");
    setInfoHeadline("Your columns are highlighted in teal & amber");
  }, [room.room]);

  const engineRef = useRef<{
    reset: () => void;
    resize: () => void;
  } | null>(null);

  // Polished HTML5 Canvas 3D Engine (theme-aware Light & Dark)
  useEffect(() => {
    if (sub === "plan") {
      engineRef.current = null;
      return;
    }
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const pal = isDark
      ? {
          bgTop: "#131a28",
          bgBot: "#070a11",
          tileA: "#1c2536",
          tileB: "#151c2b",
          wallBack: "#232d40",
          wallLeft: "#2c384e",
          wallRight: "#1e2738",
          wallFront: "#1a2230",
          win: "#9ec5f0",
          door: "#a8672f",
          doorFrame: "#6d421d",
          boardFrame: "#64748b",
          board: "#e9edf3",
          podium: "#6b4423",
          deskOther: "#4b5a70",
          deskOtherFront: "#394559",
          chairOther: "#3a4659",
          paper: "#f3f4f6",
          stroke: "rgba(0,0,0,.28)",
          colOffBg: "#334155",
          colOffFg: "#94a3b8",
        }
      : {
          bgTop: "#f7f8fa",
          bgBot: "#e9edf4",
          tileA: "#f8fafc",
          tileB: "#edf2f7",
          wallBack: "#ffffff",
          wallLeft: "#f1f5f9",
          wallRight: "#e6ecf4",
          wallFront: "#dde5ef",
          win: "#7dd3fc",
          door: "#b47138",
          doorFrame: "#7c4b22",
          boardFrame: "#94a3b8",
          board: "#ffffff",
          podium: "#85552b",
          deskOther: "#cbd5e1",
          deskOtherFront: "#94a3b8",
          chairOther: "#94a3b8",
          paper: "#ffffff",
          stroke: "rgba(15,23,42,.14)",
          colOffBg: "#cbd5e1",
          colOffFg: "#334155",
        };

    let raf = 0;
    let dirty = true;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let sel: { c: number; r: number } | null = null;
    let hovered: { c: number; r: number } | null = null;
    let anim: {
      t0: number;
      dur: number;
      from: CamState;
      to: Partial<CamState>;
    } | null = null;

    const { cols: EXAM_COLS, rows: EXAM_ROWS, colSeats } = roomConfig;
    const SX = 1.8;
    const SZ = 1.9;
    const RW = Math.max(12, EXAM_COLS * SX + 1.2);
    const RD = Math.max(11, EXAM_ROWS * SZ + 3.4);
    const RH = 3.2;
    const X0 = -((EXAM_COLS - 1) * SX) / 2;
    const Z0 = -((EXAM_ROWS - 1) * SZ) / 2 + 0.2;

    const hex = (c: string) => [
      parseInt(c.slice(1, 3), 16),
      parseInt(c.slice(3, 5), 16),
      parseInt(c.slice(5, 7), 16),
    ];

    const LIGHT = (() => {
      const v = [-0.35, 0.85, 0.4];
      const l = Math.hypot(v[0], v[1], v[2]);
      return v.map((x) => x / l);
    })();

    const shadeCol = (c: string, n: number[], k?: number) => {
      const r = hex(c);
      let s = 0.54 + 0.46 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      s *= k || 1;
      return `rgb(${Math.min(255, (r[0] * s) | 0)},${Math.min(255, (r[1] * s) | 0)},${Math.min(
        255,
        (r[2] * s) | 0
      )})`;
    };

    const faces: Face3D[] = [];
    const labels: { x: number; z: number; t: string; on: boolean }[] = [];
    const assigned: { x: number; z: number; c: number; r: number; n: number }[] = [];
    const chairBacks: {
      front: number[][];
      back: number[][];
      me: boolean;
      dim: boolean;
    }[] = [];
    const floorColCells: {
      quad: number[][];
      t: string;
      on: boolean;
    }[] = [];
    let board: number[][] | null = null;

    const addFace = (
      v: number[][],
      n: number[],
      c: string,
      o: {
        layer?: number;
        alpha?: number;
        k?: number;
        tag?: Face3D["tag"];
        dim?: boolean;
        top?: boolean;
        seat?: number;
      } = {}
    ) => {
      let cx = 0;
      let cy = 0;
      let cz = 0;
      v.forEach((p) => {
        cx += p[0];
        cy += p[1];
        cz += p[2];
      });
      faces.push({
        v,
        n,
        fill: shadeCol(c, n, o.k),
        layer: o.layer ?? 2,
        alpha: o.alpha == null ? 1 : o.alpha,
        tag: o.tag,
        dim: o.dim,
        c: [cx / 4, cy / 4, cz / 4],
        top: o.top,
      });
    };

    const addBox = (
      cx: number,
      cy: number,
      cz: number,
      w: number,
      h: number,
      d: number,
      c: string,
      o: {
        layer?: number;
        alpha?: number;
        k?: number;
        tag?: Face3D["tag"];
        dim?: boolean;
        seat?: number;
      } = {}
    ) => {
      const x0 = cx - w / 2;
      const x1 = cx + w / 2;
      const y0 = cy - h / 2;
      const y1 = cy + h / 2;
      const z0 = cz - d / 2;
      const z1 = cz + d / 2;
      addFace(
        [
          [x1, y0, z0],
          [x1, y1, z0],
          [x1, y1, z1],
          [x1, y0, z1],
        ],
        [1, 0, 0],
        c,
        o
      );
      addFace(
        [
          [x0, y0, z1],
          [x0, y1, z1],
          [x0, y1, z0],
          [x0, y0, z0],
        ],
        [-1, 0, 0],
        c,
        o
      );
      addFace(
        [
          [x0, y1, z0],
          [x0, y1, z1],
          [x1, y1, z1],
          [x1, y1, z0],
        ],
        [0, 1, 0],
        c,
        { ...o, top: !!(o && o.seat) }
      );
      addFace(
        [
          [x0, y0, z1],
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y0, z1],
        ],
        [0, -1, 0],
        c,
        o
      );
      addFace(
        [
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
          [x0, y0, z1],
        ],
        [0, 0, 1],
        c,
        o
      );
      addFace(
        [
          [x0, y0, z0],
          [x0, y1, z0],
          [x1, y1, z0],
          [x1, y0, z0],
        ],
        [0, 0, -1],
        c,
        o
      );
    };

    // Build Classroom Scene
    const hw = RW / 2;
    const hd = RD / 2;
    for (let i = 0; i < Math.floor(RW); i++) {
      for (let j = 0; j < Math.floor(RD); j++) {
        const x = -hw + i;
        const z = -hd + j;
        addFace(
          [
            [x, 0, z],
            [x, 0, z + 1],
            [x + 1, 0, z + 1],
            [x + 1, 0, z],
          ],
          [0, 1, 0],
          (i + j) % 2 ? pal.tileA : pal.tileB,
          { layer: 0 }
        );
      }
    }

    for (let c = 1; c <= EXAM_COLS; c++) {
      if (colSeats[c]) {
        const xc = X0 + (c - 1) * SX;
        addFace(
          [
            [xc - 0.9, 0.01, Z0 - 0.7],
            [xc - 0.9, 0.01, Z0 + (EXAM_ROWS - 1) * SZ + 1.3],
            [xc + 0.9, 0.01, Z0 + (EXAM_ROWS - 1) * SZ + 1.3],
            [xc + 0.9, 0.01, Z0 - 0.7],
          ],
          [0, 1, 0],
          "#14b8a6",
          { layer: 1, alpha: isDark ? 0.3 : 0.22, k: 1.25 }
        );
      }
    }

    // Walls
    addFace(
      [
        [-hw, 0, -hd],
        [-hw, RH, -hd],
        [hw, RH, -hd],
        [hw, 0, -hd],
      ],
      [0, 0, 1],
      pal.wallBack,
      { layer: 2 }
    );
    addFace(
      [
        [-hw, 0, hd],
        [-hw, RH, hd],
        [-hw, RH, -hd],
        [-hw, 0, -hd],
      ],
      [1, 0, 0],
      pal.wallLeft,
      { layer: 2 }
    );
    addFace(
      [
        [hw, 0, -hd],
        [hw, RH, -hd],
        [hw, RH, hd],
        [hw, 0, hd],
      ],
      [-1, 0, 0],
      pal.wallRight,
      { layer: 2 }
    );
    addFace(
      [
        [hw, 0, hd],
        [hw, RH, hd],
        [-hw, RH, hd],
        [-hw, 0, hd],
      ],
      [0, 0, -1],
      pal.wallFront,
      { layer: 2 }
    );

    // Warm DIU wood wainscoting along lower walls
    addBox(-hw + 0.015, 0.56, 0, 0.03, 1.12, RD, pal.podium, { layer: 2, alpha: 0.48, k: 1.05 });
    addBox(hw - 0.015, 0.56, 0, 0.03, 1.12, RD, pal.podium, { layer: 2, alpha: 0.48, k: 1.05 });

    // Amber top architectural trim, side wall beams, corner pillars & subtle baseboards
    addBox(0, RH - 0.06, -hd + 0.04, RW, 0.1, 0.08, "#f59e0b", { layer: 3, k: 1.1 });
    addBox(-hw + 0.04, RH - 0.06, 0, 0.08, 0.1, RD, pal.boardFrame, { layer: 3, k: 0.95 });
    addBox(hw - 0.04, RH - 0.06, 0, 0.08, 0.1, RD, pal.boardFrame, { layer: 3, k: 0.95 });
    addBox(-hw + 0.08, RH / 2, -hd + 0.08, 0.16, RH, 0.16, pal.boardFrame, { layer: 3, k: 0.95 });
    addBox(hw - 0.08, RH / 2, -hd + 0.08, 0.16, RH, 0.16, pal.boardFrame, { layer: 3, k: 0.95 });
    addBox(0, 0.06, -hd + 0.025, RW, 0.12, 0.05, pal.boardFrame, { layer: 3, k: 0.9 });

    // Subtle front teaching zone mat under podium + DIU center aisle border stripes
    addFace(
      [
        [2.75, 0.008, -hd + 0.25],
        [2.75, 0.008, -hd + 1.85],
        [4.55, 0.008, -hd + 1.85],
        [4.55, 0.008, -hd + 0.25],
      ],
      [0, 1, 0],
      "#14b8a6",
      { layer: 1, alpha: isDark ? 0.16 : 0.12, k: 1.1 }
    );
    // Warm DIU terracotta aisle border lines
    addFace(
      [
        [-0.95, 0.009, Z0 - 0.85],
        [-0.95, 0.009, Z0 + (EXAM_ROWS - 1) * SZ + 1.35],
        [-0.86, 0.009, Z0 + (EXAM_ROWS - 1) * SZ + 1.35],
        [-0.86, 0.009, Z0 - 0.85],
      ],
      [0, 1, 0],
      "#b45309",
      { layer: 1, alpha: isDark ? 0.45 : 0.38, k: 1.1 }
    );
    addFace(
      [
        [0.86, 0.009, Z0 - 0.85],
        [0.86, 0.009, Z0 + (EXAM_ROWS - 1) * SZ + 1.35],
        [0.95, 0.009, Z0 + (EXAM_ROWS - 1) * SZ + 1.35],
        [0.95, 0.009, Z0 - 0.85],
      ],
      [0, 1, 0],
      "#b45309",
      { layer: 1, alpha: isDark ? 0.45 : 0.38, k: 1.1 }
    );
    addBox(-hw + 0.025, 0.06, 0, 0.05, 0.12, RD, pal.boardFrame, { layer: 3, k: 0.9 });
    addBox(hw - 0.025, 0.06, 0, 0.05, 0.12, RD, pal.boardFrame, { layer: 3, k: 0.9 });

    // Subtle wall-to-floor ambient occlusion shadow along back, left, right walls
    addFace(
      [
        [-hw, 0.005, -hd],
        [-hw, 0.005, -hd + 0.45],
        [hw, 0.005, -hd + 0.45],
        [hw, 0.005, -hd],
      ],
      [0, 1, 0],
      "#000000",
      { layer: 1, alpha: isDark ? 0.24 : 0.09, k: 1 }
    );
    addFace(
      [
        [-hw, 0.005, -hd],
        [-hw, 0.005, hd],
        [-hw + 0.4, 0.005, hd],
        [-hw + 0.4, 0.005, -hd],
      ],
      [0, 1, 0],
      "#000000",
      { layer: 1, alpha: isDark ? 0.2 : 0.07, k: 1 }
    );
    addFace(
      [
        [hw - 0.4, 0.005, -hd],
        [hw - 0.4, 0.005, hd],
        [hw, 0.005, hd],
        [hw, 0.005, -hd],
      ],
      [0, 1, 0],
      "#000000",
      { layer: 1, alpha: isDark ? 0.2 : 0.07, k: 1 }
    );

    // Windows with sills, mullions, DIU curtain drapes & subtle floor light
    [-2.6, 0.1, 2.8].forEach((z) => {
      addFace(
        [
          [-hw + 0.02, 1.34, z - 0.86],
          [-hw + 0.02, 2.66, z - 0.86],
          [-hw + 0.02, 2.66, z + 0.86],
          [-hw + 0.02, 1.34, z + 0.86],
        ],
        [1, 0, 0],
        pal.boardFrame,
        { layer: 3 }
      );
      addFace(
        [
          [-hw + 0.03, 1.4, z - 0.8],
          [-hw + 0.03, 2.6, z - 0.8],
          [-hw + 0.03, 2.6, z + 0.8],
          [-hw + 0.03, 1.4, z + 0.8],
        ],
        [1, 0, 0],
        pal.win,
        { layer: 3, k: 1.18 }
      );
      // Window mullions, sill & sleek side curtain drapes
      addBox(-hw + 0.04, 2.0, z, 0.04, 1.2, 0.05, pal.boardFrame, { layer: 3 });
      addBox(-hw + 0.04, 2.0, z, 0.04, 0.05, 1.6, pal.boardFrame, { layer: 3 });
      addBox(-hw + 0.08, 1.34, z, 0.14, 0.06, 1.78, pal.boardFrame, { layer: 3, k: 1.05 });
      addBox(-hw + 0.05, 2.0, z - 0.78, 0.05, 1.36, 0.16, isDark ? "#0f766e" : "#1e293b", {
        layer: 3,
      });
      addBox(-hw + 0.05, 2.0, z + 0.78, 0.05, 1.36, 0.16, isDark ? "#0f766e" : "#1e293b", {
        layer: 3,
      });
      // Subtle floor daylight reflection
      addFace(
        [
          [-hw + 0.25, 0.008, z - 0.72],
          [-hw + 0.25, 0.008, z + 0.72],
          [-hw + 2.15, 0.008, z + 0.72],
          [-hw + 2.15, 0.008, z - 0.72],
        ],
        [0, 1, 0],
        pal.win,
        { layer: 1, alpha: isDark ? 0.07 : 0.14, k: 1.2 }
      );
    });

    // Door with frame, vision glass & brass handle
    addFace(
      [
        [-hw + 0.02, 0, -hd + 0.54],
        [-hw + 0.02, 2.36, -hd + 0.54],
        [-hw + 0.02, 2.36, -hd + 1.86],
        [-hw + 0.02, 0, -hd + 1.86],
      ],
      [1, 0, 0],
      pal.doorFrame,
      { layer: 3 }
    );
    addFace(
      [
        [-hw + 0.03, 0, -hd + 0.6],
        [-hw + 0.03, 2.3, -hd + 0.6],
        [-hw + 0.03, 2.3, -hd + 1.8],
        [-hw + 0.03, 0, -hd + 1.8],
      ],
      [1, 0, 0],
      pal.door,
      { layer: 3 }
    );
    // Door vision window & handle
    addFace(
      [
        [-hw + 0.04, 1.35, -hd + 1.02],
        [-hw + 0.04, 1.98, -hd + 1.02],
        [-hw + 0.04, 1.98, -hd + 1.38],
        [-hw + 0.04, 1.35, -hd + 1.38],
      ],
      [1, 0, 0],
      pal.win,
      { layer: 3, k: 1.1 }
    );
    addBox(-hw + 0.06, 1.04, -hd + 1.62, 0.06, 0.05, 0.18, "#f59e0b", { layer: 4, k: 1.15 });

    // Whiteboard Frame + Surface + Marker Tray + Markers & Eraser
    addBox(0, 1.77, -hd + 0.03, 5.4, 1.7, 0.04, pal.boardFrame, { layer: 3 });
    addFace(
      [
        [-2.6, 1.0, -hd + 0.06],
        [-2.6, 2.55, -hd + 0.06],
        [2.6, 2.55, -hd + 0.06],
        [2.6, 1.0, -hd + 0.06],
      ],
      [0, 0, 1],
      pal.board,
      { layer: 3, k: 1.1 }
    );
    addBox(0, 0.92, -hd + 0.1, 3.6, 0.06, 0.14, pal.boardFrame, { layer: 3 });
    addBox(-0.8, 0.97, -hd + 0.12, 0.18, 0.035, 0.06, "#14b8a6", { layer: 4, k: 1.1 });
    addBox(-0.55, 0.97, -hd + 0.12, 0.18, 0.035, 0.06, "#f59e0b", { layer: 4, k: 1.1 });
    addBox(0.65, 0.98, -hd + 0.12, 0.24, 0.05, 0.09, "#334155", { layer: 4 });
    // Wall clock next to whiteboard + hands
    addBox(3.45, 2.35, -hd + 0.04, 0.52, 0.52, 0.05, pal.boardFrame, { layer: 3 });
    addFace(
      [
        [3.24, 2.14, -hd + 0.07],
        [3.24, 2.56, -hd + 0.07],
        [3.66, 2.56, -hd + 0.07],
        [3.66, 2.14, -hd + 0.07],
      ],
      [0, 0, 1],
      pal.board,
      { layer: 3, k: 1.1 }
    );
    addBox(3.45, 2.41, -hd + 0.08, 0.025, 0.14, 0.015, "#0f172a", { layer: 4 });
    addBox(3.51, 2.35, -hd + 0.08, 0.12, 0.025, 0.015, "#14b8a6", { layer: 4 });

    // Overhead split AC unit above whiteboard
    addBox(0, RH - 0.36, -hd + 0.14, 1.8, 0.24, 0.22, pal.paper, { layer: 3, k: 1.05 });
    addBox(0, RH - 0.43, -hd + 0.24, 1.56, 0.04, 0.03, "#14b8a6", { layer: 4, k: 1.1 });

    // Right wall notice board with pinned cards
    addBox(hw - 0.03, 1.85, -0.4, 0.05, 1.35, 2.3, pal.boardFrame, { layer: 3 });
    addFace(
      [
        [hw - 0.06, 1.24, -1.48],
        [hw - 0.06, 2.46, -1.48],
        [hw - 0.06, 2.46, 0.68],
        [hw - 0.06, 1.24, 0.68],
      ],
      [-1, 0, 0],
      pal.podium,
      { layer: 3, k: 1.08 }
    );
    addFace(
      [
        [hw - 0.07, 1.68, -1.25],
        [hw - 0.07, 2.26, -1.25],
        [hw - 0.07, 2.26, -0.58],
        [hw - 0.07, 1.68, -0.58],
      ],
      [-1, 0, 0],
      pal.paper,
      { layer: 4, k: 1.05 }
    );
    addFace(
      [
        [hw - 0.07, 1.56, -0.35],
        [hw - 0.07, 2.22, -0.35],
        [hw - 0.07, 2.22, 0.42],
        [hw - 0.07, 1.56, 0.42],
      ],
      [-1, 0, 0],
      "#14b8a6",
      { layer: 4, k: 1.08 }
    );

    board = [
      [-2.6, 2.55, -hd + 0.07],
      [2.6, 2.55, -hd + 0.07],
      [-2.6, 1.0, -hd + 0.07],
      [2.6, 1.0, -hd + 0.07],
    ];

    // Teacher podium + floor shadow + exam booklet + laptop + teacher chair
    addFace(
      [
        [3.15, 0.009, -hd + 0.56],
        [3.15, 0.009, -hd + 1.44],
        [4.25, 0.009, -hd + 1.44],
        [4.25, 0.009, -hd + 0.56],
      ],
      [0, 1, 0],
      "#000000",
      { layer: 1, alpha: isDark ? 0.28 : 0.12, k: 1 }
    );
    addBox(3.7, 0.6, -hd + 1.0, 0.9, 1.2, 0.7, pal.podium, { layer: 4 });
    addBox(3.7, 1.23, -hd + 1.0, 1.02, 0.07, 0.8, pal.door, { layer: 4 });
    addBox(3.7, 0.92, -hd + 1.36, 0.72, 0.05, 0.02, "#f59e0b", { layer: 4, k: 1.1 });
    addBox(3.52, 1.28, -hd + 1.02, 0.34, 0.02, 0.26, pal.paper, { layer: 4 });
    addBox(3.88, 1.28, -hd + 1.0, 0.32, 0.025, 0.24, "#334155", { layer: 4 });
    addBox(3.88, 1.39, -hd + 0.89, 0.32, 0.22, 0.02, "#1e293b", { layer: 4 });
    addFace(
      [
        [3.74, 1.31, -hd + 0.91],
        [3.74, 1.48, -hd + 0.91],
        [4.02, 1.48, -hd + 0.91],
        [4.02, 1.31, -hd + 0.91],
      ],
      [0, 0, 1],
      "#38bdf8",
      { layer: 4, k: 1.15 }
    );

    // Authentic DIU Tablet-Arm Exam Chairs
    for (let r = 1; r <= EXAM_ROWS; r++) {
      for (let cc = 1; cc <= EXAM_COLS; cc++) {
        const xx = X0 + (cc - 1) * SX;
        const zz = Z0 + (r - 1) * SZ;
        const n = colSeats[cc] || 0;
        const me = !!(n && r <= n);
        const cx = !!(n && !me);
        const tag = { c: cc, r, me, cx };
        const dim = !me;

        const padCol = me ? "#0f766e" : cx ? "#1e4b47" : "#1e293b";
        const seatWood = me ? "#14b8a6" : cx ? "#21665f" : isDark ? "#b87a35" : "#d49547";
        const backWood = me ? "#f59e0b" : cx ? "#6b7b92" : isDark ? "#c4843b" : "#dda153";
        const frameCol = isDark ? "#111827" : "#334155";
        const rackCol = isDark ? "#1f2937" : "#475569";

        // Soft floor contact shadow
        addFace(
          [
            [xx - 0.56, 0.006, zz - 0.52],
            [xx - 0.56, 0.006, zz + 0.72],
            [xx + 0.62, 0.006, zz + 0.72],
            [xx + 0.62, 0.006, zz - 0.52],
          ],
          [0, 1, 0],
          "#000000",
          { layer: 1, alpha: isDark ? 0.25 : 0.11, k: 1 }
        );

        // 4 slim dark-steel chair legs + side cross-bars + under-seat wire rack
        addBox(xx - 0.27, 0.23, zz + 0.06, 0.045, 0.46, 0.045, frameCol, { layer: 5, dim });
        addBox(xx + 0.27, 0.23, zz + 0.06, 0.045, 0.46, 0.045, frameCol, { layer: 5, dim });
        addBox(xx - 0.27, 0.23, zz + 0.54, 0.045, 0.46, 0.045, frameCol, { layer: 5, dim });
        addBox(xx + 0.27, 0.23, zz + 0.54, 0.045, 0.46, 0.045, frameCol, { layer: 5, dim });
        // Side horizontal rails & front/back cross-bars (matches real DIU chair)
        addBox(xx - 0.27, 0.16, zz + 0.3, 0.03, 0.03, 0.48, frameCol, { layer: 5, dim });
        addBox(xx + 0.27, 0.16, zz + 0.3, 0.03, 0.03, 0.48, frameCol, { layer: 5, dim });
        addBox(xx, 0.16, zz + 0.06, 0.54, 0.03, 0.03, frameCol, { layer: 5, dim });
        addBox(xx, 0.16, zz + 0.54, 0.54, 0.03, 0.03, frameCol, { layer: 5, dim });
        addBox(xx, 0.2, zz + 0.3, 0.52, 0.02, 0.44, rackCol, { layer: 5, dim });

        // DIU wooden seat pan
        addBox(xx, 0.46, zz + 0.3, 0.62, 0.055, 0.56, seatWood, { layer: 5, seat: 1, tag, dim });

        // 2 slim metal backrest uprights + taller DIU wooden backrest
        addBox(xx - 0.28, 0.74, zz + 0.56, 0.04, 0.58, 0.04, frameCol, { layer: 5, dim });
        addBox(xx + 0.28, 0.74, zz + 0.56, 0.04, 0.58, 0.04, frameCol, { layer: 5, dim });
        addBox(xx, 0.87, zz + 0.57, 0.58, 0.34, 0.05, backWood, { layer: 5, dim, tag });

        // Store front & back backrest quads for 3D "DIU" engraving
        chairBacks.push({
          front: [
            [xx + 0.26, 1.02, zz + 0.542],
            [xx - 0.26, 1.02, zz + 0.542],
            [xx + 0.26, 0.72, zz + 0.542],
            [xx - 0.26, 0.72, zz + 0.542],
          ],
          back: [
            [xx - 0.26, 1.02, zz + 0.598],
            [xx + 0.26, 1.02, zz + 0.598],
            [xx - 0.26, 0.72, zz + 0.598],
            [xx + 0.26, 0.72, zz + 0.598],
          ],
          me,
          dim,
        });

        // Front-right metal support arm + dark tablet-arm writing pad
        addBox(xx + 0.28, 0.6, zz + 0.07, 0.045, 0.28, 0.045, frameCol, { layer: 5, dim });
        addBox(xx + 0.14, 0.74, zz - 0.12, 0.54, 0.045, 0.68, padCol, {
          layer: 5,
          seat: 1,
          tag,
          dim,
        });

        if (me) {
          addFace(
            [
              [xx - 0.5, 0.012, zz - 0.42],
              [xx - 0.5, 0.012, zz + 0.66],
              [xx + 0.54, 0.012, zz + 0.66],
              [xx + 0.54, 0.012, zz - 0.42],
            ],
            [0, 1, 0],
            "#2dd4bf",
            { layer: 1, alpha: isDark ? 0.22 : 0.16, k: 1.2 }
          );
          addBox(xx + 0.14, 0.775, zz - 0.12, 0.38, 0.012, 0.46, pal.paper, { layer: 5, tag });
          addBox(xx + 0.26, 0.79, zz - 0.08, 0.025, 0.012, 0.2, "#f59e0b", { layer: 5, tag });
          assigned.push({ x: xx, z: zz + 0.1, c: cc, r, n: assigned.length + 1 });
        }
      }
    }

    for (let q = 1; q <= EXAM_COLS; q++) {
      const qx = X0 + (q - 1) * SX;
      const qz0 = Z0 + (EXAM_ROWS - 1) * SZ + 1.18;
      const qz1 = qz0 + 0.56;
      const isColOn = !!colSeats[q];
      floorColCells.push({
        quad: [
          [qx - 0.58, 0.016, qz0],
          [qx + 0.58, 0.016, qz0],
          [qx - 0.58, 0.016, qz1],
          [qx + 0.58, 0.016, qz1],
        ],
        t: `C${q}`,
        on: isColOn,
      });
      labels.push({
        x: qx,
        z: Z0 + (EXAM_ROWS - 1) * SZ + 1.75,
        t: `C${q}`,
        on: isColOn,
      });
    }

    const defaults = (m: SubMode): CamState => {
      if (m === "mine" && assigned.length) {
        let sx = 0;
        let sz = 0;
        assigned.forEach((p) => {
          sx += p.x;
          sz += p.z;
        });
        return {
          fp: 0,
          tx: sx / assigned.length,
          ty: 0.8,
          tz: sz / assigned.length,
          yaw: 0.5,
          pitch: 1.0,
          dist: Math.max(9, assigned.length * 0.55 + 7),
          f: 1,
          ex: 0,
          ey: 0,
          ez: 0,
        };
      }
      if (m === "pov" && assigned.length) {
        const p = assigned[0];
        const ez = p.z + 1.35;
        const yw = Math.atan2(-p.x * 0.7, ez + RD / 2 - 0.4);
        const pt = Math.atan2(1.75 - 1.4, ez + RD / 2);
        return {
          fp: 1,
          ex: p.x,
          ey: 1.4,
          ez,
          yaw: yw,
          pitch: pt * 0.8,
          f: 0.8,
          tx: 0,
          ty: 0,
          tz: 0,
          dist: 0,
        };
      }
      return {
        fp: 0,
        tx: 0,
        ty: 0.9,
        tz: 0.2,
        yaw: 0.62,
        pitch: 0.52,
        dist: 13.6,
        f: 1,
        ex: 0,
        ey: 0,
        ez: 0,
      };
    };

    const cam: CamState = defaults(sub);

    const vec = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cr = (a: number[], b: number[]) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const nm = (a: number[]) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };

    let eye = [0, 0, 0];
    let fw = [0, 0, -1];
    let rt = [1, 0, 0];
    let up = [0, 1, 0];
    let F = 400;
    let hits: { p: number[][]; t: NonNullable<Face3D["tag"]>; z: number }[] = [];

    const frame = () => {
      const cp = Math.cos(cam.pitch);
      const sp = Math.sin(cam.pitch);
      if (cam.fp) {
        eye = [cam.ex, cam.ey, cam.ez];
        fw = [Math.sin(cam.yaw) * cp, sp, -Math.cos(cam.yaw) * cp];
      } else {
        eye = [
          cam.tx + cam.dist * cp * Math.sin(cam.yaw),
          cam.ty + cam.dist * sp,
          cam.tz + cam.dist * cp * Math.cos(cam.yaw),
        ];
        fw = nm(vec([cam.tx, cam.ty, cam.tz], eye));
      }
      rt = nm(cr(fw, [0, 1, 0]));
      up = cr(rt, fw);
      F = H * 0.95 * cam.f;
    };

    const proj = (p: number[]) => {
      const v = vec(p, eye);
      const z = dot(v, fw);
      if (z < 0.25) return null;
      return [W / 2 + (dot(v, rt) / z) * F, H / 2 - (dot(v, up) / z) * F, z];
    };

    const inPoly = (pt: number[], poly: number[][]) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i];
        const b = poly[j];
        if (
          a[1] > pt[1] !== b[1] > pt[1] &&
          pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]
        ) {
          c = !c;
        }
      }
      return c;
    };

    const draw = () => {
      frame();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, pal.bgTop);
      g.addColorStop(1, pal.bgBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.44, 16, W * 0.5, H * 0.48, Math.max(W, H) * 0.62);
      rg.addColorStop(0, isDark ? "rgba(20, 184, 166, 0.09)" : "rgba(20, 184, 166, 0.08)");
      rg.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
      hits = [];

      const list: (Face3D & { d?: number })[] = [];
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        const toVec = vec(eye, f.c);
        if (dot(f.n, toVec) <= 0) continue;
        list.push({ ...f, d: Math.hypot(toVec[0], toVec[1], toVec[2]) });
      }
      list.sort((a, b) => a.layer - b.layer || (a.layer >= 5 ? (b.d || 0) - (a.d || 0) : 0));

      for (let k = 0; k < list.length; k++) {
        const f2 = list[k];
        const pts: number[][] = [];
        let ok = true;
        for (let m = 0; m < 4; m++) {
          const p = proj(f2.v[m]);
          if (!p) {
            ok = false;
            break;
          }
          pts.push(p);
        }
        if (!ok) continue;

        const dm = sub === "mine" && f2.dim;
        const selF = sel && f2.tag && f2.tag.c === sel.c && f2.tag.r === sel.r;
        const hovF = hovered && f2.tag && f2.tag.c === hovered.c && f2.tag.r === hovered.r;
        ctx.globalAlpha = f2.alpha * (dm ? 0.3 : 1);
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let q = 1; q < 4; q++) ctx.lineTo(pts[q][0], pts[q][1]);
        ctx.closePath();
        ctx.fillStyle = selF && f2.top ? "#fbbf24" : f2.fill;
        ctx.fill();
        if (hovF && f2.top && !selF) {
          ctx.save();
          ctx.globalAlpha = 0.18;
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.restore();
        }
        if (f2.layer === 0) {
          ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.035)" : "rgba(15, 23, 42, 0.045)";
          ctx.lineWidth = 0.75;
          ctx.stroke();
        } else if (f2.layer >= 3) {
          ctx.strokeStyle = selF && f2.top ? "#f59e0b" : hovF && f2.top ? "#14b8a6" : pal.stroke;
          ctx.lineWidth = selF && f2.top ? 2.4 : hovF && f2.top ? 1.8 : 1;
          ctx.stroke();
        }
        if (f2.top && f2.tag) hits.push({ p: pts, t: f2.tag, z: f2.d || 0 });
      }
      ctx.globalAlpha = 1;

      if (board) {
        const a = proj(board[0]);
        const b = proj(board[1]);
        const c = proj(board[2]);
        const d = proj(board[3]);
        if (a && b && c && d && dot(vec(eye, board[0]), [0, 0, 1]) > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.lineTo(d[0], d[1]);
          ctx.lineTo(c[0], c[1]);
          ctx.closePath();
          ctx.clip();

          const ux = (b[0] - a[0] + (d[0] - c[0])) / 2;
          const uy = (b[1] - a[1] + (d[1] - c[1])) / 2;
          const vx = (c[0] - a[0] + (d[0] - b[0])) / 2;
          const vy = (c[1] - a[1] + (d[1] - b[1])) / 2;
          const cx = (a[0] + b[0] + c[0] + d[0]) / 4;
          const cy = (a[1] + b[1] + c[1] + d[1]) / 4;
          const ox = cx - ux * 0.5 - vx * 0.5;
          const oy = cy - uy * 0.5 - vy * 0.5;

          ctx.transform(ux / 520, uy / 520, vx / 155, vy / 155, ox, oy);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#0f766e";
          ctx.font = "800 13px Geist, Arial, sans-serif";
          ctx.fillText(
            `${courseCode ? `${courseCode} · ` : ""}EXAM HALL · ROOM ${room.room}`,
            260,
            28,
            440
          );
          ctx.fillStyle = "rgba(20, 184, 166, 0.35)";
          ctx.fillRect(150, 40, 220, 2);
          ctx.fillStyle = "#0f172a";
          ctx.font = "800 31px Geist, Arial, sans-serif";
          ctx.fillText(courseName, 260, 66, 440);
          ctx.font = "600 18px Geist, Arial, sans-serif";
          ctx.fillStyle = "#475569";
          ctx.fillText(
            `${sectionLabel}${teacherCode ? ` · ${teacherCode}` : ""}${
              timeStr ? ` · ${timeStr}` : ""
            }`,
            260,
            108,
            440
          );
          // Subtle diagonal whiteboard gloss sheen
          ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(130, 0);
          ctx.lineTo(50, 155);
          ctx.lineTo(-40, 155);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw "DIU" engraving in 3D on both front & back of every chair backrest
      const drawChairDIU = (quad: number[][], normal: number[], isMe: boolean, isDim: boolean) => {
        const dist = Math.hypot(eye[0] - quad[0][0], eye[1] - quad[0][1], eye[2] - quad[0][2]) || 1;
        if (F / dist < 24) return;
        if (dot(vec(eye, quad[0]), normal) <= 0) return;
        const a = proj(quad[0]);
        const b = proj(quad[1]);
        const c = proj(quad[2]);
        const d = proj(quad[3]);
        if (!a || !b || !c || !d) return;

        ctx.save();
        ctx.globalAlpha = sub === "mine" && isDim ? 0.28 : 0.82;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(d[0], d[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.closePath();
        ctx.clip();

        const ux = (b[0] - a[0] + (d[0] - c[0])) / 2;
        const uy = (b[1] - a[1] + (d[1] - c[1])) / 2;
        const vx = (c[0] - a[0] + (d[0] - b[0])) / 2;
        const vy = (c[1] - a[1] + (d[1] - b[1])) / 2;
        const cx = (a[0] + b[0] + c[0] + d[0]) / 4;
        const cy = (a[1] + b[1] + c[1] + d[1]) / 4;
        const ox = cx - ux * 0.5 - vx * 0.5;
        const oy = cy - uy * 0.5 - vy * 0.5;

        ctx.transform(ux / 100, uy / 100, vx / 60, vy / 60, ox, oy);
        ctx.fillStyle = isMe ? "#451a03" : isDark ? "#2a1608" : "#3f200b";
        ctx.font = "900 32px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("DIU", 50, 31);
        ctx.restore();
      };

      chairBacks.forEach((cb) => {
        drawChairDIU(cb.front, [0, 0, -1], cb.me, cb.dim);
        drawChairDIU(cb.back, [0, 0, 1], cb.me, cb.dim);
      });

      // Perspective-mapped rounded C1..C6 tile cells flush on the floor behind Row 4
      floorColCells.forEach((cell) => {
        const a = proj(cell.quad[0]);
        const b = proj(cell.quad[1]);
        const c = proj(cell.quad[2]);
        const d = proj(cell.quad[3]);
        if (!a || !b || !c || !d) return;

        ctx.save();
        const ux = (b[0] - a[0] + (d[0] - c[0])) / 2;
        const uy = (b[1] - a[1] + (d[1] - c[1])) / 2;
        const vx = (c[0] - a[0] + (d[0] - b[0])) / 2;
        const vy = (c[1] - a[1] + (d[1] - b[1])) / 2;
        const cx = (a[0] + b[0] + c[0] + d[0]) / 4;
        const cy = (a[1] + b[1] + c[1] + d[1]) / 4;
        const ox = cx - ux * 0.5 - vx * 0.5;
        const oy = cy - uy * 0.5 - vy * 0.5;

        ctx.transform(ux / 100, uy / 100, vx / 54, vy / 54, ox, oy);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(2, 2, 96, 50, 18);
        else ctx.rect(2, 2, 96, 50);
        ctx.fillStyle = cell.on ? "#f59e0b" : pal.colOffBg;
        ctx.globalAlpha = cell.on ? 0.96 : 0.88;
        ctx.fill();
        ctx.strokeStyle = cell.on
          ? "rgba(255, 255, 255, 0.4)"
          : isDark
          ? "rgba(255, 255, 255, 0.14)"
          : "rgba(15, 23, 42, 0.14)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.fillStyle = cell.on ? "#1c1917" : pal.colOffFg;
        ctx.font = "800 28px Geist, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cell.t, 50, 28);
        ctx.restore();
      });

      // Subtle Row labels along the left aisle
      for (let rr = 1; rr <= EXAM_ROWS; rr++) {
        const rp = proj([X0 - 1.15, 0.02, Z0 + (rr - 1) * SZ]);
        if (!rp) continue;
        const rs = Math.max(0.55, Math.min(1.1, F / (rp[2] * 42)));
        ctx.save();
        ctx.translate(rp[0], rp[1]);
        ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.55)" : "rgba(51, 65, 85, 0.65)";
        ctx.font = `700 ${11 * rs}px Geist, Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`R${rr}`, 0, 0);
        ctx.restore();
      }

      assigned.forEach((a) => {
        const distToSeat = Math.hypot(eye[0] - a.x, eye[1], eye[2] - a.z) || 1;
        if (sub === "3d" && F / distToSeat < 30) return;
        const p = proj([a.x, 1.1, a.z]);
        if (!p) return;
        const r = Math.max(7, Math.min(15, (F / p[2]) * 0.22));
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = isDark ? "#0b0f17" : "#ffffff";
        ctx.beginPath();
        ctx.arc(p[0], p[1], r + 2.2, 0, 6.3);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#14b8a6";
        ctx.beginPath();
        ctx.arc(p[0], p[1], r, 0, 6.3);
        ctx.fill();
        ctx.fillStyle = "#04201d";
        ctx.font = `800 ${Math.round(r * 1.05)}px Geist, Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(a.n), p[0], p[1] + 0.5);
      });

      // Floating 3D callout pill above selected desk
      if (sel) {
        const sx = X0 + (sel.c - 1) * SX;
        const sz = Z0 + (sel.r - 1) * SZ;
        const sp = proj([sx, 1.48, sz]);
        if (sp) {
          const tagText = `C${sel.c} · R${sel.r}`;
          ctx.save();
          ctx.font = "800 11.5px Geist, Arial, sans-serif";
          const tw = ctx.measureText(tagText).width + 16;
          const th = 24;
          ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
          ctx.shadowBlur = 8;
          ctx.shadowOffsetY = 2;
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(sp[0] - tw / 2, sp[1] - th / 2, tw, th, 999);
          else ctx.rect(sp[0] - tw / 2, sp[1] - th / 2, tw, th);
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.fillStyle = "#1c1917";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(tagText, sp[0], sp[1] + 0.5);
          ctx.restore();
        }
      }
    };

    const loop = () => {
      raf = 0;
      if (anim) {
        const t = Math.min(1, (performance.now() - anim.t0) / anim.dur);
        const e = 1 - Math.pow(1 - t, 3);
        (["tx", "ty", "tz", "yaw", "pitch", "dist", "f", "ex", "ey", "ez"] as const).forEach(
          (k) => {
            if (anim!.to[k] != null && anim!.from[k] != null) {
              cam[k] = anim!.from[k] + (anim!.to[k]! - anim!.from[k]) * e;
            }
          }
        );
        if (t >= 1) {
          Object.assign(cam, anim.to);
          anim = null;
        }
        dirty = true;
      }
      if (dirty) {
        dirty = false;
        draw();
      }
      if (anim || dirty) raf = requestAnimationFrame(loop);
    };

    const kick = () => {
      dirty = true;
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const to = (d: Partial<CamState>, dur = 500) => {
      anim = { t0: performance.now(), dur, from: { ...cam }, to: d };
      if (d.fp != null) cam.fp = d.fp;
      kick();
    };

    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(200, r.width);
      H = Math.max(200, r.height);
      cv.width = W * dpr;
      cv.height = H * dpr;
      kick();
    };

    const hitTest = (x: number, y: number) => {
      let best: (typeof hits)[number] | null = null;
      hits.forEach((h) => {
        if (inPoly([x, y], h.p) && (!best || h.z < best.z)) best = h;
      });
      return best as (typeof hits)[number] | null;
    };

    // Pointer / Pinch / Wheel controls
    const pts: Record<number, [number, number]> = {};
    let down: { x: number; y: number; t: number; moved: number } | null = null;
    let pinch = 0;

    const zoom = (k: number) => {
      if (cam.fp) cam.f = Math.max(0.8, Math.min(3, cam.f / k));
      else cam.dist = Math.max(7, Math.min(30, cam.dist * k));
      kick();
    };

    cv.onpointerdown = (e) => {
      cv.setPointerCapture(e.pointerId);
      pts[e.pointerId] = [e.clientX, e.clientY];
      down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
      cv.style.cursor = "grabbing";
      anim = null;
      const keys = Object.keys(pts);
      if (keys.length === 2) {
        const a = pts[Number(keys[0])];
        const b = pts[Number(keys[1])];
        pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
      }
    };

    cv.onpointermove = (e) => {
      if (!pts[e.pointerId]) {
        if (e.pointerType === "mouse") {
          const r = cv.getBoundingClientRect();
          const h = hitTest(e.clientX - r.left, e.clientY - r.top);
          const nextHov = h ? { c: h.t.c, r: h.t.r } : null;
          const changed =
            (nextHov?.c ?? null) !== (hovered?.c ?? null) ||
            (nextHov?.r ?? null) !== (hovered?.r ?? null);
          hovered = nextHov;
          cv.style.cursor = hovered ? "pointer" : "grab";
          if (changed) kick();
        }
        return;
      }
      const px = pts[e.pointerId];
      const dx = e.clientX - px[0];
      const dy = e.clientY - px[1];
      pts[e.pointerId] = [e.clientX, e.clientY];
      const keys = Object.keys(pts);
      if (keys.length === 2) {
        const a = pts[Number(keys[0])];
        const b = pts[Number(keys[1])];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom(pinch / d);
        pinch = d;
        if (down) down.moved = 99;
        return;
      }
      if (down) down.moved += Math.abs(dx) + Math.abs(dy);
      if (cam.fp) {
        cam.yaw = Math.max(-1.3, Math.min(1.3, cam.yaw + dx * 0.005));
        cam.pitch = Math.max(-0.6, Math.min(0.5, cam.pitch + dy * 0.004));
      } else {
        cam.yaw -= dx * 0.009;
        cam.pitch = Math.max(0.12, Math.min(1.4, cam.pitch + dy * 0.007));
      }
      kick();
    };

    const onPointerUp = (e: PointerEvent) => {
      const was = pts[e.pointerId];
      delete pts[e.pointerId];
      pinch = 0;
      if (down && was && down.moved < 7 && performance.now() - down.t < 500) {
        const r = cv.getBoundingClientRect();
        const h = hitTest(e.clientX - r.left, e.clientY - r.top);
        sel = h ? { c: h.t.c, r: h.t.r } : null;
        if (sel) {
          setInfoHeadline(cellInfoText(`${sel.c}-${sel.r}`));
        } else {
          setInfoHeadline("Your columns are highlighted in teal & amber");
        }
        kick();
      }
      down = null;
      cv.style.cursor = hovered ? "pointer" : "grab";
    };

    cv.onpointerup = onPointerUp;
    cv.onpointercancel = (e) => {
      delete pts[e.pointerId];
      down = null;
      cv.style.cursor = hovered ? "pointer" : "grab";
    };
    cv.ondblclick = () => {
      to(defaults(sub), 450);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1);
    };
    cv.addEventListener("wheel", onWheel, { passive: false });

    if (sub === "3d") {
      cam.yaw = 0.62 - 0.5;
      cam.dist = 20;
      kick();
      setTimeout(() => {
        if (canvasRef.current) to(defaults("3d"), 700);
      }, 30);
    }

    resize();
    window.addEventListener("resize", resize);

    engineRef.current = {
      reset: () => {
        sel = null;
        setInfoHeadline("Your columns are highlighted in teal & amber");
        to(defaults(sub), 600);
      },
      resize: () => {
        requestAnimationFrame(resize);
        setTimeout(resize, 60);
      },
    };

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      cv.removeEventListener("wheel", onWheel);
      cv.onpointerdown = null;
      cv.onpointermove = null;
      cv.onpointerup = null;
      cv.onpointercancel = null;
      cv.ondblclick = null;
      engineRef.current = null;
    };
  }, [sub, isDark, roomConfig, courseName, sectionLabel, teacherCode, timeStr]);

  const handleShare = async () => {
    const colTxt = roomConfig.mineCols.map((c) => `Col-${c}`).join(", ");
    const txt = `${courseCode ? `${courseCode} · ` : ""}${sectionLabel} · Room ${
      room.room
    } · ${colTxt}\n${dateStr || ""}${dateStr && timeStr ? ", " : ""}${timeStr || ""}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${courseName} seat plan`, text: txt, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(`${txt}\n${window.location.href}`);
        setCopiedToast(true);
        setTimeout(() => setCopiedToast(false), 2400);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="sm-3d-wrap">
      {/* 3D Canvas / Top Plan Viewport */}
      <div ref={viewWrapRef} className={`sm-vw ${expanded ? "fs" : ""}`}>
        <div className="sm-vt">
          <span className="sm-c" style={{ whiteSpace: "nowrap" }}>
            <DoorOpen className="i" />
            <span>Room {room.room}</span>
            {roomConfig.mineCols.length > 0 && (
              <span
                className="sm-c-cols"
                style={{
                  marginLeft: 2,
                  padding: "2px 6px",
                  borderRadius: 999,
                  background: "rgba(20, 184, 166, 0.18)",
                  color: isDark ? "#5eead4" : "#0f766e",
                  fontSize: 10,
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                }}
              >
                {roomConfig.mineCols.map((c) => `C${c}`).join("·")}
              </span>
            )}
          </span>
          <span className="sp" />
          {sub !== "plan" && (
            <button
              type="button"
              className="sm-vb"
              aria-label="Reset view"
              onClick={() => engineRef.current?.reset()}
            >
              <RotateCcw className="i" />
            </button>
          )}
          <button
            type="button"
            className="sm-vb"
            aria-label="Fullscreen"
            onClick={() => {
              setExpanded((v) => !v);
              engineRef.current?.resize();
            }}
          >
            {expanded ? <Minimize2 className="i" /> : <Maximize2 className="i" />}
          </button>
        </div>

        {sub === "plan" ? (
          <div className="sm-pl" style={{ paddingTop: 64, paddingBottom: 76 }}>
            <div className="sm-bd2">WHITEBOARD</div>
            <div className="sm-pr">
              <div className="sm-dr">DOOR</div>
              <div>
                <div
                  className="sm-gd"
                  style={{ gridTemplateColumns: `repeat(${roomConfig.cols}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: roomConfig.rows }, (_, ri) => {
                    const row = ri + 1;
                    return Array.from({ length: roomConfig.cols }, (__, ci) => {
                      const c = ci + 1;
                      const n = roomConfig.colSeats[c] || 0;
                      const cls = n ? (row <= n ? "me" : "cx") : "";
                      const key = `${c}-${row}`;
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`sm-cl ${cls} ${selectedCell === key ? "sel" : ""}`}
                          aria-label={`Column ${c} row ${row}`}
                          onClick={() => setSelectedCell(key)}
                        >
                          R{row}
                        </button>
                      );
                    });
                  })}
                </div>
                <div
                  className="sm-gd"
                  style={{ gridTemplateColumns: `repeat(${roomConfig.cols}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: roomConfig.cols }, (_, ci) => {
                    const c2 = ci + 1;
                    return (
                      <div key={c2} className={`sm-cn ${roomConfig.colSeats[c2] ? "on" : ""}`}>
                        C{c2}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            {selectedCell && (
              <div
                className="sm-vh sel"
                style={{ position: "static", marginTop: 14, display: "flex", pointerEvents: "auto" }}
              >
                {cellInfoText(selectedCell)}
              </div>
            )}
          </div>
        ) : (
          <canvas ref={canvasRef} id="cv" role="img" aria-label="3D view of the exam room" />
        )}

        {/* 4 Sub-mode Tabs docked inside bottom of Room Viewport */}
        <div className="sm-sub sm-sub-dock" role="group" aria-label="3D mode">
          <button
            type="button"
            aria-pressed={sub === "3d"}
            onClick={() => {
              setSub("3d");
              setSelectedCell(null);
              setInfoHeadline("Your columns are highlighted in teal & amber");
            }}
          >
            <Box className="i" />
            <span>3D room</span>
          </button>
          <button
            type="button"
            aria-pressed={sub === "mine"}
            onClick={() => {
              setSub("mine");
              setSelectedCell(null);
              setInfoHeadline("Your columns are highlighted in teal & amber");
            }}
          >
            <MapPin className="i" />
            <span>My columns</span>
          </button>
          <button
            type="button"
            aria-pressed={sub === "pov"}
            onClick={() => {
              setSub("pov");
              setSelectedCell(null);
              setInfoHeadline("Your columns are highlighted in teal & amber");
            }}
          >
            <Eye className="i" />
            <span>Front POV</span>
          </button>
          <button
            type="button"
            aria-pressed={sub === "plan"}
            onClick={() => {
              setSub("plan");
              setSelectedCell(null);
            }}
          >
            <Grid3X3 className="i" />
            <span>Top plan</span>
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="sm-lg">
        <span>
          <i style={{ background: "#14b8a6" }} />
          Your columns
        </span>
        <span>
          <i style={{ background: "#64748b" }} />
          Other section
        </span>
      </div>

      {/* Info + Share */}
      <div className="sm-in">
        <div>
          <b>{infoHeadline}</b>
        </div>
        <button type="button" className="sm-sh" onClick={handleShare}>
          {copiedToast ? <Check className="i" /> : <Share2 className="i" />}
          <span>{copiedToast ? "Copied" : "Share"}</span>
        </button>
      </div>
    </div>
  );
}
