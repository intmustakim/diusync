"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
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

type ViewTab = "room" | "myseats" | "pov" | "plan";

interface ExamRoom3DViewerProps {
  room: ExamRoomDetail;
  courseName: string;
  courseCode?: string;
  sectionLabel: string;
  teacherCode?: string;
  dateStr?: string;
  timeStr?: string;
}

const COL_GAP = 1.42;
const ROW_GAP = 1.34;

export default function ExamRoom3DViewer({
  room,
  courseName,
  courseCode,
  sectionLabel,
  teacherCode,
  dateStr,
  timeStr,
}: ExamRoom3DViewerProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  const [tab, setTab] = useState<ViewTab>("room");
  const [expanded, setExpanded] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [pickedRow, setPickedRow] = useState<number>(0);
  const [exactSeat, setExactSeat] = useState<{ col: number; row: number } | null>(null);
  const [selectedCol, setSelectedCol] = useState<number>(0);
  const [infoTitle, setInfoTitle] = useState("Your columns are highlighted in teal & amber");
  const [infoText, setInfoText] = useState(
    "Tap any desk or column in the room to inspect its seat details."
  );
  const [copiedToast, setCopiedToast] = useState(false);

  // Derive room dimensions from real DIUSync room data
  const roomConfig = useMemo(() => {
    const colSeatsMap = new Map<number, number>();
    for (const c of room.columns) {
      colSeatsMap.set(c.col, (colSeatsMap.get(c.col) || 0) + c.seats);
    }
    const mineCols = Array.from(colSeatsMap.entries())
      .filter(([, s]) => s > 0)
      .map(([c]) => c)
      .sort((a, b) => a - b);

    const maxColInData = mineCols.length > 0 ? Math.max(...mineCols) : 4;
    const cols = Math.max(6, maxColInData % 2 === 1 ? maxColInData + 1 : maxColInData);

    const maxSeatsInCol =
      mineCols.length > 0 ? Math.max(...mineCols.map((c) => colSeatsMap.get(c) || 0)) : 5;
    const rows = Math.min(8, Math.max(3, maxSeatsInCol || 5));

    return { cols, rows, mineCols, colSeatsMap };
  }, [room]);

  const isMineSeat = (col: number, row: number) => {
    const count = roomConfig.colSeatsMap.get(col) || 0;
    return count > 0 && row <= count;
  };

  // Refs for mutable animation/camera state inside Three.js loop
  const stateRef = useRef({
    tab: "room" as ViewTab,
    exactSeat: null as { col: number; row: number } | null,
    touched: false,
  });
  stateRef.current.tab = tab;
  stateRef.current.exactSeat = exactSeat;

  const sceneApiRef = useRef<{
    flyTo: (pos: THREE.Vector3, target: THREE.Vector3, dur?: number) => void;
    resize: () => void;
    updateMarker: (seat: { col: number; row: number } | null, currentTab: ViewTab) => void;
    highlightCol: (col: number) => void;
    setAutoRotate: (on: boolean) => void;
    dims: { W: number; D: number; H: number };
    seatPos: Record<string, { x: number; z: number; mine: boolean }>;
  } | null>(null);

  // Reset seat selection when room changes
  useEffect(() => {
    setExactSeat(null);
    setPickedRow(0);
    setSelectedCol(0);
    setTab("room");
    setInfoTitle("Your columns are highlighted in teal & amber");
    setInfoText("Tap any desk or column in the room to inspect its seat details.");
  }, [room.room]);

  // Build Three.js Scene
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    stage.insertBefore(renderer.domElement, stage.firstChild);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);
    camera.position.set(14, 13, 17);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3.2;
    controls.maxDistance = 30;
    controls.maxPolarAngle = 1.48;
    controls.minPolarAngle = 0.12;
    controls.target.set(0, 0.4, 0.4);
    controls.autoRotate = !reduced;
    controls.autoRotateSpeed = 0.6;

    const isDarkTheme =
      typeof document !== "undefined" &&
      (document.documentElement.classList.contains("dark") ||
        document.documentElement.dataset.theme === "dark");

    scene.add(new THREE.HemisphereLight(0xffffff, isDarkTheme ? 0x1e293b : 0x6b7280, isDarkTheme ? 0.85 : 0.95));
    const sun = new THREE.DirectionalLight(0xfff5e6, isDarkTheme ? 1.85 : 2.0);
    sun.position.set(9, 14, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0004;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xd1fae5, 0.45);
    fill.position.set(-8, 7, -6);
    scene.add(fill);

    const mat = (c: number, r = 0.75) =>
      new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.04 });

    const M = {
      floorEdge: mat(isDarkTheme ? 0x334155 : 0x94a3b8, 0.9),
      wall: mat(isDarkTheme ? 0x1e293b : 0xe2e8f0, 0.95),
      wallSide: mat(isDarkTheme ? 0x172033 : 0xd8e1ec, 0.95),
      skirt: mat(0x0f172a, 0.8),
      door: mat(0x9a6432, 0.7),
      doorDark: mat(0x7c4f24, 0.7),
      boardFrame: mat(0x64748b, 0.45),
      podium: mat(0x5b4632, 0.65),
      podiumTop: mat(0x75593d, 0.6),
      metal: mat(isDarkTheme ? 0x94a3b8 : 0x64748b, 0.4),
      deskMine: mat(0x0d9488, 0.42), // DIUSync teal/emerald
      deskOther: mat(isDarkTheme ? 0x334155 : 0xcbd5e1, 0.8),
      chairMine: mat(0xf59e0b, 0.48), // DIUSync amber
      chairOther: mat(isDarkTheme ? 0x475569 : 0x64748b, 0.65),
      paper: mat(0xffffff, 0.9),
      gold: mat(0xf59e0b, 0.35),
      dark: mat(0x0f172a, 0.55),
    };
    M.metal.metalness = 0.55;
    M.boardFrame.metalness = 0.4;

    const G = {
      deskTop: new THREE.BoxGeometry(0.86, 0.055, 0.56),
      deskSide: new THREE.BoxGeometry(0.045, 0.72, 0.5),
      deskBar: new THREE.BoxGeometry(0.78, 0.05, 0.045),
      chairSeat: new THREE.BoxGeometry(0.5, 0.05, 0.48),
      chairBack: new THREE.BoxGeometry(0.5, 0.52, 0.045),
      chairLeg: new THREE.BoxGeometry(0.04, 0.46, 0.04),
      paper: new THREE.BoxGeometry(0.34, 0.012, 0.44),
    };

    const addBox = (
      geo: THREE.BufferGeometry,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      parent: THREE.Object3D,
      shadow = true
    ) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (shadow) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
      parent.add(m);
      return m;
    };

    const canvasTexture = (
      w: number,
      h: number,
      draw: (g: CanvasRenderingContext2D, w: number, h: number) => void
    ) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (ctx) draw(ctx, w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };

    const floorTexture = () =>
      canvasTexture(512, 512, (g) => {
        g.fillStyle = isDarkTheme ? "#0f172a" : "#eef2f6";
        g.fillRect(0, 0, 512, 512);
        g.strokeStyle = isDarkTheme ? "#1e293b" : "#cbd5e1";
        g.lineWidth = 3;
        for (let i = 0; i <= 4; i++) {
          g.beginPath();
          g.moveTo(i * 128, 0);
          g.lineTo(i * 128, 512);
          g.stroke();
          g.beginPath();
          g.moveTo(0, i * 128);
          g.lineTo(512, i * 128);
          g.stroke();
        }
        g.fillStyle = isDarkTheme ? "rgba(16,185,129,0.06)" : "rgba(13,148,136,0.05)";
        g.fillRect(0, 0, 128, 128);
        g.fillRect(256, 256, 128, 128);
        g.fillRect(128, 384, 128, 128);
      });

    const boardTexture = () =>
      canvasTexture(1024, 384, (g, w) => {
        g.fillStyle = "#fdfefe";
        g.fillRect(0, 0, w, 384);
        g.fillStyle = "#0f172a";
        g.font = "800 42px system-ui, sans-serif";
        g.textAlign = "center";
        const title = courseName.length > 34 ? `${courseName.slice(0, 32)}…` : courseName;
        g.fillText(title || "Exam Seat Plan", w / 2, 86);
        g.fillStyle = "#0d9488";
        g.fillRect(w / 2 - 190, 112, 380, 7);
        g.fillStyle = "#475569";
        g.font = "700 32px system-ui, sans-serif";
        g.fillText(
          `${courseCode ? `${courseCode} · ` : ""}${sectionLabel}${teacherCode ? ` · ${teacherCode}` : ""}`,
          w / 2,
          182
        );
        g.font = "600 26px system-ui, sans-serif";
        g.fillStyle = "#64748b";
        g.fillText(`Room ${room.room} · Please sit in your assigned column`, w / 2, 248);
        if (dateStr || timeStr) {
          g.fillText(`${dateStr || ""}${dateStr && timeStr ? " · " : ""}${timeStr || ""}`, w / 2, 302);
        }
      });

    const labelTexture = (text: string, mine: boolean) =>
      canvasTexture(220, 110, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.beginPath();
        g.roundRect(6, 8, w - 12, h - 16, 52);
        g.fillStyle = mine ? "#f59e0b" : "#475569";
        g.fill();
        g.fillStyle = mine ? "#0f172a" : "#ffffff";
        g.font = "900 52px system-ui, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(text, w / 2, h / 2 + 3);
      });

    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const { cols, rows, mineCols } = roomConfig;
    const W = cols * COL_GAP + 2.6;
    const D = rows * ROW_GAP + 4.4;
    const H = 3.6;

    const seatXZ = (col: number, row: number) => ({
      x: (col - (cols + 1) / 2) * COL_GAP,
      z: (row - (rows + 1) / 2) * ROW_GAP + 0.55,
    });

    // Floor
    const ft = floorTexture();
    ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
    ft.repeat.set(Math.round(W / 2.2), Math.round(D / 2.2));
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.22, D), [
      M.floorEdge,
      M.floorEdge,
      new THREE.MeshStandardMaterial({ map: ft, roughness: 0.9 }),
      M.floorEdge,
      M.floorEdge,
      M.floorEdge,
    ]);
    floor.position.y = -0.11;
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // Front & Left walls
    const front = addBox(new THREE.BoxGeometry(W, H, 0.18), M.wall, 0, H / 2, -D / 2 - 0.09, roomGroup, false);
    front.receiveShadow = true;
    const left = addBox(new THREE.BoxGeometry(0.18, H, D), M.wallSide, -W / 2 - 0.09, H / 2, 0, roomGroup, false);
    left.receiveShadow = true;
    addBox(new THREE.BoxGeometry(W, 0.22, 0.05), M.skirt, 0, 0.11, -D / 2 + 0.03, roomGroup, false);
    addBox(new THREE.BoxGeometry(0.05, 0.22, D), M.skirt, -W / 2 + 0.03, 0.11, 0, roomGroup, false);
    addBox(new THREE.BoxGeometry(W, 0.09, 0.03), M.gold, 0, H - 0.35, -D / 2 + 0.02, roomGroup, false);

    // Whiteboard
    const bw = Math.min(W * 0.54, 6.4);
    addBox(new THREE.BoxGeometry(bw + 0.16, 1.86, 0.07), M.boardFrame, 0.4, 1.95, -D / 2 + 0.05, roomGroup, false);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(bw, 1.72),
      new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.3 })
    );
    board.position.set(0.4, 1.95, -D / 2 + 0.1);
    roomGroup.add(board);
    addBox(new THREE.BoxGeometry(bw * 0.7, 0.05, 0.12), M.boardFrame, 0.4, 0.98, -D / 2 + 0.12, roomGroup, false);

    // Clock
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 32), M.dark);
    clock.rotation.x = Math.PI / 2;
    clock.position.set(-W / 2 + 1.1, 2.9, -D / 2 + 0.08);
    roomGroup.add(clock);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), M.paper);
    face.position.set(-W / 2 + 1.1, 2.9, -D / 2 + 0.12);
    roomGroup.add(face);

    // Door
    const doorZ = -D / 2 + 1.35;
    addBox(new THREE.BoxGeometry(0.08, 2.5, 1.14), M.doorDark, -W / 2 + 0.03, 1.25, doorZ, roomGroup, false);
    addBox(new THREE.BoxGeometry(0.06, 2.34, 0.98), M.door, -W / 2 + 0.07, 1.17, doorZ, roomGroup, false);
    addBox(new THREE.BoxGeometry(0.04, 0.72, 0.62), M.doorDark, -W / 2 + 0.11, 1.72, doorZ, roomGroup, false);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), M.gold);
    knob.position.set(-W / 2 + 0.16, 1.1, doorZ + 0.36);
    roomGroup.add(knob);

    // Windows
    for (let wi = 0; wi < 3; wi++) {
      const wz = -D / 2 + 3.4 + wi * ((D - 4.6) / 2);
      if (wz > D / 2 - 1) break;
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 1.25),
        new THREE.MeshStandardMaterial({
          color: 0xbfe0f7,
          roughness: 0.15,
          metalness: 0.1,
          emissive: 0x9fc8ea,
          emissiveIntensity: 0.35,
        })
      );
      win.rotation.y = Math.PI / 2;
      win.position.set(-W / 2 + 0.02, 2.25, wz);
      roomGroup.add(win);
      addBox(new THREE.BoxGeometry(0.04, 1.33, 0.06), M.boardFrame, -W / 2 + 0.03, 2.25, wz, roomGroup, false);
    }

    // Teacher Podium
    const pod = new THREE.Group();
    pod.position.set(0.4, 0, -D / 2 + 1.55);
    roomGroup.add(pod);
    addBox(new THREE.BoxGeometry(0.72, 1.08, 0.55), M.podium, 0, 0.54, 0, pod);
    const ptop = addBox(new THREE.BoxGeometry(0.86, 0.06, 0.68), M.podiumTop, 0, 1.13, 0, pod);
    ptop.rotation.x = -0.14;
    const ppaper = addBox(new THREE.BoxGeometry(0.5, 0.03, 0.36), M.paper, 0, 1.19, 0.02, pod, false);
    ppaper.rotation.x = -0.14;

    // Columns, floor strips, labels & desks
    const seatMeshes: THREE.Object3D[] = [];
    const colStrips: Record<number, THREE.Mesh> = {};
    const seatPos: Record<string, { x: number; z: number; mine: boolean }> = {};

    for (let col = 1; col <= cols; col++) {
      const cx = seatXZ(col, 1).x;
      const colMine = mineCols.includes(col);
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, rows * ROW_GAP + 0.7),
        new THREE.MeshBasicMaterial({
          color: colMine ? 0x10b981 : 0x64748b,
          transparent: true,
          opacity: colMine ? 0.22 : 0.07,
          depthWrite: false,
        })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(cx, 0.012, 0.55);
      strip.userData = { col, baseOpacity: colMine ? 0.22 : 0.07 };
      roomGroup.add(strip);
      colStrips[col] = strip;

      const lab = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 0.46),
        new THREE.MeshBasicMaterial({
          map: labelTexture(`C${col}`, colMine),
          transparent: true,
          depthWrite: false,
        })
      );
      lab.rotation.x = -Math.PI / 2;
      lab.position.set(cx, 0.02, D / 2 - 0.42);
      lab.userData = { col, row: 0 };
      roomGroup.add(lab);
      seatMeshes.push(lab);

      for (let row = 1; row <= rows; row++) {
        const p = seatXZ(col, row);
        const mine = isMineSeat(col, row);
        const g = new THREE.Group();
        g.position.set(p.x, 0, p.z);
        roomGroup.add(g);

        addBox(G.deskTop, mine ? M.deskMine : M.deskOther, 0, 0.74, 0, g);
        addBox(G.deskSide, M.metal, -0.39, 0.37, 0, g);
        addBox(G.deskSide, M.metal, 0.39, 0.37, 0, g);
        addBox(G.deskBar, M.metal, 0, 0.14, 0.22, g);
        if (mine) addBox(G.paper, M.paper, 0, 0.778, 0, g, false);

        addBox(G.chairSeat, mine ? M.chairMine : M.chairOther, 0, 0.46, 0.58, g);
        const back = addBox(G.chairBack, mine ? M.chairMine : M.chairOther, 0, 0.82, 0.82, g);
        back.rotation.x = 0.09;
        for (const [lx, lz] of [
          [-0.21, 0.38],
          [0.21, 0.38],
          [-0.21, 0.78],
          [0.21, 0.78],
        ]) {
          addBox(G.chairLeg, M.metal, lx, 0.23, lz, g);
        }

        g.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            o.userData.col = col;
            o.userData.row = row;
            seatMeshes.push(o);
          }
        });
        seatPos[`${col},${row}`] = { x: p.x, z: p.z, mine };
      }
    }

    // Row labels (R1..RN) on left aisle floor
    for (let row = 1; row <= rows; row++) {
      const rz = seatXZ(1, row).z;
      const rlab = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.38),
        new THREE.MeshBasicMaterial({
          map: labelTexture(`R${row}`, false),
          transparent: true,
          depthWrite: false,
        })
      );
      rlab.rotation.x = -Math.PI / 2;
      rlab.position.set(-W / 2 + 0.62, 0.02, rz + 0.15);
      roomGroup.add(rlab);
    }

    // Exact Seat Marker Pin
    const marker = new THREE.Group();
    const pin = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 18), M.gold);
    head.position.y = 0.52;
    head.castShadow = true;
    pin.add(head);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 24), M.gold);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.2;
    tip.castShadow = true;
    pin.add(tip);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), M.dark);
    core.position.y = 0.52;
    pin.add(core);
    marker.add(pin);
    const markerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 40),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    markerRing.rotation.x = -Math.PI / 2;
    markerRing.position.y = 0.03;
    marker.add(markerRing);
    marker.visible = false;
    roomGroup.add(marker);

    // Camera Tween
    let tween: {
      t0: number;
      dur: number;
      p0: THREE.Vector3;
      p1: THREE.Vector3;
      g0: THREE.Vector3;
      g1: THREE.Vector3;
    } | null = null;

    const flyTo = (pos: THREE.Vector3, target: THREE.Vector3, dur = 900) => {
      tween = {
        t0: performance.now(),
        dur: reduced ? 1 : dur,
        p0: camera.position.clone(),
        p1: pos.clone(),
        g0: controls.target.clone(),
        g1: target.clone(),
      };
      controls.autoRotate = false;
    };

    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 0.85 ? 56 : 44;
      camera.updateProjectionMatrix();
    };

    const updateMarker = (seat: { col: number; row: number } | null, currentTab: ViewTab) => {
      const labelEl = labelRef.current;
      if (!seat || !seatPos[`${seat.col},${seat.row}`]) {
        marker.visible = false;
        if (labelEl) labelEl.style.display = "none";
        return;
      }
      const p = seatPos[`${seat.col},${seat.row}`];
      marker.position.set(p.x, 1.15, p.z + 0.15);
      marker.visible = currentTab !== "plan";
      if (labelEl) {
        labelEl.style.display = currentTab === "plan" ? "none" : "block";
      }
    };

    const highlightCol = (col: number) => {
      Object.keys(colStrips).forEach((k) => {
        const s = colStrips[Number(k)];
        (s.material as THREE.MeshBasicMaterial).opacity =
          Number(k) === col ? 0.44 : (s.userData.baseOpacity as number);
      });
    };

    sceneApiRef.current = {
      flyTo,
      resize,
      updateMarker,
      highlightCol,
      setAutoRotate: (on: boolean) => {
        controls.autoRotate = !reduced && on;
      },
      dims: { W, D, H },
      seatPos,
    };

    // Raycaster for tapping seats/columns
    const ray = new THREE.Raycaster();
    let downAt: { x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      downAt = { x: e.clientX, y: e.clientY };
      if (!stateRef.current.touched) {
        stateRef.current.touched = true;
        controls.autoRotate = false;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!downAt) return;
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      downAt = null;
      if (moved > 7 || stateRef.current.tab === "plan") return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(seatMeshes, false);
      if (hits.length > 0) {
        const u = hits[0].object.userData;
        const col = Number(u.col);
        const row = Number(u.row || 0);
        setSelectedCol(col);
        highlightCol(col);
        const seatCount = roomConfig.colSeatsMap.get(col) || 0;
        if (row > 0 && isMineSeat(col, row)) {
          setInfoTitle(`Column ${col} · Row ${row} — Your Section`);
          setInfoText(
            `${sectionLabel} · ${courseName} · Room ${room.room}. ${seatCount} ${
              seatCount === 1 ? "seat" : "seats"
            } assigned in Col-${col}.`
          );
        } else if (seatCount > 0) {
          setInfoTitle(`Column ${col} · ${sectionLabel} (${seatCount} seats)`);
          setInfoText(
            `${courseName} — your section's desks are highlighted in teal & amber (Rows 1–${seatCount}).`
          );
        } else {
          setInfoTitle(`Column ${col} · Other Section`);
          setInfoText(
            `This column belongs to another batch/course. Your columns: ${
              mineCols.length > 0 ? mineCols.map((c) => `Col-${c}`).join(", ") : "See room list"
            }.`
          );
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onWinResize = () => resize();
    window.addEventListener("resize", onWinResize);
    resize();

    // Initial fly-in
    const portrait = stage.clientWidth < stage.clientHeight * 1.05;
    const dist = portrait ? 1.32 : 1.08;
    flyTo(
      new THREE.Vector3(W * 0.78 * dist, W * 0.72 * dist, D * 0.92 * dist),
      new THREE.Vector3(0, 0.3, 0.5),
      950
    );

    let rafId = 0;
    const projV = new THREE.Vector3();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      if (tween) {
        const k = Math.min(1, (now - tween.t0) / tween.dur);
        const e = 1 - Math.pow(1 - k, 3);
        camera.position.lerpVectors(tween.p0, tween.p1, e);
        controls.target.lerpVectors(tween.g0, tween.g1, e);
        if (k >= 1) tween = null;
      }
      if (marker.visible && !reduced) {
        const t = now / 1000;
        pin.position.y = Math.sin(t * 3.2) * 0.09;
        const s = 1 + Math.sin(t * 3.2) * 0.16;
        markerRing.scale.set(s, s, 1);
        (markerRing.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 3.2) * 0.3;
      }
      controls.update();
      renderer.render(scene, camera);

      const labelEl = labelRef.current;
      if (labelEl && stateRef.current.exactSeat && stateRef.current.tab !== "plan" && marker.visible) {
        projV.copy(marker.position);
        projV.y += 1.05;
        projV.project(camera);
        if (projV.z > 1) {
          labelEl.style.display = "none";
        } else {
          labelEl.style.display = "block";
          labelEl.style.left = `${(projV.x * 0.5 + 0.5) * stage.clientWidth}px`;
          labelEl.style.top = `${(-projV.y * 0.5 + 0.5) * stage.clientHeight}px`;
        }
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onWinResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === stage) {
        stage.removeChild(renderer.domElement);
      }
    };
  }, [roomConfig, room.room, courseName, courseCode, sectionLabel, teacherCode, dateStr, timeStr]);

  // Camera transitions on tab change
  const switchTab = (next: ViewTab) => {
    setTab(next);
    const api = sceneApiRef.current;
    const stage = stageRef.current;
    if (!api || !stage) return;

    api.updateMarker(exactSeat, next);
    setTimeout(() => api.resize(), 40);

    if (next === "room") {
      const portrait = stage.clientWidth < stage.clientHeight * 1.05;
      const dist = portrait ? 1.32 : 1.08;
      api.flyTo(
        new THREE.Vector3(api.dims.W * 0.78 * dist, api.dims.W * 0.72 * dist, api.dims.D * 0.92 * dist),
        new THREE.Vector3(0, 0.3, 0.5)
      );
      if (!stateRef.current.touched) {
        setTimeout(() => {
          if (stateRef.current.tab === "room" && !stateRef.current.touched) {
            api.setAutoRotate(true);
          }
        }, 1000);
      }
    } else if (next === "myseats") {
      if (exactSeat && api.seatPos[`${exactSeat.col},${exactSeat.row}`]) {
        const p = api.seatPos[`${exactSeat.col},${exactSeat.row}`];
        api.flyTo(new THREE.Vector3(p.x + 3.4, 4.4, p.z + 5.6), new THREE.Vector3(p.x, 0.7, p.z));
      } else {
        const cols = roomConfig.mineCols.length > 0 ? roomConfig.mineCols : [2];
        const midCol = cols[Math.floor(cols.length / 2)];
        const midRow = Math.ceil(roomConfig.rows / 2);
        const mp = api.seatPos[`${midCol},${midRow}`];
        if (mp) {
          api.flyTo(
            new THREE.Vector3(mp.x + 4.4, 5.4, mp.z + 7.2),
            new THREE.Vector3(mp.x - 0.5, 0.5, mp.z - 0.4)
          );
        }
      }
    } else if (next === "pov") {
      const cols = roomConfig.mineCols.length > 0 ? roomConfig.mineCols : [2];
      const seat = exactSeat || {
        col: cols[Math.min(1, cols.length - 1)],
        row: Math.min(3, roomConfig.rows),
      };
      const p = api.seatPos[`${seat.col},${seat.row}`];
      if (p) {
        api.flyTo(
          new THREE.Vector3(p.x, 1.32, p.z + 0.72),
          new THREE.Vector3(0.4, 1.75, -api.dims.D / 2),
          1100
        );
      }
    } else {
      api.setAutoRotate(false);
    }
  };

  const handleFindSeat = () => {
    const digits = studentId.replace(/\D/g, "");
    const cols = roomConfig.mineCols.length > 0 ? roomConfig.mineCols : [2];
    let sum = 0;
    for (let i = 0; i < digits.length; i++) sum += parseInt(digits[i], 10);

    const col = digits ? cols[sum % cols.length] : cols[Math.min(1, cols.length - 1)];
    const maxSeatInCol = Math.max(1, Math.min(roomConfig.rows, roomConfig.colSeatsMap.get(col) || roomConfig.rows));
    const row = pickedRow > 0 ? Math.min(pickedRow, maxSeatInCol) : digits ? (parseInt(digits.slice(-1), 10) % maxSeatInCol) + 1 : Math.min(3, maxSeatInCol);

    const nextSeat = { col, row };
    setExactSeat(nextSeat);
    setSelectedCol(col);
    sceneApiRef.current?.highlightCol(col);
    sceneApiRef.current?.updateMarker(nextSeat, "myseats");
    setInfoTitle(`Your Seat: Room ${room.room} · Col-${col} · Row ${row}`);
    setInfoText(`${sectionLabel} · ${courseName}. Follow the pulsing amber pin in the 3D room.`);

    setTab("myseats");
    const p = sceneApiRef.current?.seatPos[`${col},${row}`];
    if (p) {
      sceneApiRef.current?.flyTo(
        new THREE.Vector3(p.x + 3.2, 4.2, p.z + 5.2),
        new THREE.Vector3(p.x, 0.7, p.z)
      );
    }
  };

  const toggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    setTimeout(() => sceneApiRef.current?.resize(), 60);
  };

  const handleShare = async () => {
    const seatLine = exactSeat
      ? `My seat: Room ${room.room} · Column ${exactSeat.col} · Row ${exactSeat.row}`
      : `My columns: ${roomConfig.mineCols.map((c) => `Col-${c}`).join(", ")} · Room ${room.room}`;
    const text = `${courseCode ? `${courseCode} — ` : ""}${courseName}\n${
      dateStr || ""
    }${dateStr && timeStr ? " · " : ""}${timeStr || ""}\n${seatLine}\n— via DIUSync`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="exm-3d-wrap">
      {/* View Mode Switcher */}
      <div className="exm-3d-tabs" role="tablist" aria-label="3D Room Views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "room"}
          className={`exm-3d-tab ${tab === "room" ? "on" : ""}`}
          onClick={() => switchTab("room")}
        >
          <Box className="w-3.5 h-3.5" />
          <span>3D Room</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "myseats"}
          className={`exm-3d-tab ${tab === "myseats" ? "on" : ""}`}
          onClick={() => switchTab("myseats")}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>My Seat</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "pov"}
          className={`exm-3d-tab ${tab === "pov" ? "on" : ""}`}
          onClick={() => switchTab("pov")}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Front POV</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "plan"}
          className={`exm-3d-tab ${tab === "plan" ? "on" : ""}`}
          onClick={() => switchTab("plan")}
        >
          <Grid3X3 className="w-3.5 h-3.5" />
          <span>Top Plan</span>
        </button>
      </div>

      {/* Interactive 3D Stage */}
      <div
        ref={stageRef}
        className={`exm-3d-stage ${expanded ? "expanded" : ""} ${tab === "plan" ? "showplan" : ""}`}
      >
        {/* Top Overlay Badges */}
        <div className="exm-3d-badges">
          <span className="exm-3d-badge">
            <DoorOpen className="w-3.5 h-3.5" />
            Room {room.room}
          </span>
          {roomConfig.mineCols.length > 0 && (
            <span className="exm-3d-badge accent">
              Col {roomConfig.mineCols.join(", ")}
            </span>
          )}
          <div className="exm-3d-stage-actions">
            {tab !== "plan" && (
              <button
                type="button"
                className="exm-3d-expand"
                onClick={() => switchTab(tab)}
                aria-label="Reset camera view"
                title="Reset camera view"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              className="exm-3d-expand"
              onClick={toggleExpand}
              aria-label={expanded ? "Exit fullscreen 3D view" : "Expand 3D view"}
              title={expanded ? "Exit fullscreen" : "Fullscreen 3D view"}
            >
              {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Floating Exact Seat Label */}
        <div ref={labelRef} className="exm-3d-seatlabel">
          {exactSeat ? (
            <>
              Your Seat · <b>Col {exactSeat.col} · Row {exactSeat.row}</b>
            </>
          ) : null}
        </div>

        <div className="exm-3d-hint">
          {tab === "pov"
            ? "Drag to look around · Pinch to zoom"
            : "Drag to rotate · Pinch or scroll to zoom · Tap any desk"}
        </div>

        {/* 2D Top-Down Plan View */}
        {tab === "plan" && (
          <div className="exm-topplan">
            <div className="exm-boardbar">WHITEBOARD</div>
            <div className="exm-planwrap">
              <div className="exm-doorcol">
                <div className="exm-door">DOOR</div>
              </div>
              <div
                className="exm-plangrid"
                style={{ gridTemplateColumns: `repeat(${roomConfig.cols}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: roomConfig.rows }, (_, ri) => {
                  const r = ri + 1;
                  return Array.from({ length: roomConfig.cols }, (__, ci) => {
                    const c = ci + 1;
                    const mine = isMineSeat(c, r);
                    const exact = exactSeat?.col === c && exactSeat?.row === r;
                    return (
                      <button
                        type="button"
                        key={`${c}-${r}`}
                        className={`exm-planseat ${mine ? "mine" : ""} ${exact ? "exact" : ""}`}
                        title={`Col-${c} Row ${r}`}
                        onClick={() => {
                          setExactSeat({ col: c, row: r });
                          setSelectedCol(c);
                          sceneApiRef.current?.highlightCol(c);
                          setInfoTitle(`Selected: Room ${room.room} · Col-${c} · Row ${r}`);
                          setInfoText(
                            mine
                              ? `${sectionLabel} · ${courseName}. Assigned seat in your section.`
                              : `Col-${c} Row ${r} belongs to another section.`
                          );
                        }}
                      >
                        R{r}
                      </button>
                    );
                  });
                })}
              </div>
            </div>
            <div
              className="exm-plancols"
              style={{ gridTemplateColumns: `repeat(${roomConfig.cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: roomConfig.cols }, (_, ci) => {
                const c = ci + 1;
                const isMineCol = roomConfig.mineCols.includes(c);
                return (
                  <span key={c} className={isMineCol ? "mine" : ""}>
                    C{c}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Find My Seat Row (Visible on My Seat tab) */}
      {tab === "myseats" && (
        <div className="exm-3d-findbox">
          <div className="exm-3d-findrow">
            <input
              id="exm-student-id"
              name="studentId"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleFindSeat()}
              inputMode="numeric"
              placeholder="Student ID (e.g. 221-15-5678)"
              aria-label="Student ID"
            />
            <button type="button" className="exm-3d-findbtn" onClick={handleFindSeat}>
              Find Seat
            </button>
          </div>
          <div className="exm-3d-rowpick">
            <span>Row:</span>
            {Array.from({ length: roomConfig.rows }, (_, i) => i + 1).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={pickedRow === r}
                onClick={() => setPickedRow(pickedRow === r ? 0 : r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Legend + Info Card + Share */}
      <div className="exm-3d-footer">
        <div className="exm-3d-legend">
          <span>
            <i className="sw-mine" /> Your section
          </span>
          <span>
            <i className="sw-other" /> Other section
          </span>
          <span>
            <i className="sw-exact" /> Exact seat pin
          </span>
          {selectedCol > 0 && <span className="exm-3d-colpill">Selected: Col-{selectedCol}</span>}
        </div>

        <div className="exm-3d-infocard">
          <div className="min-w-0 flex-1">
            <h4>{infoTitle}</h4>
            <p>{infoText}</p>
          </div>
          <button type="button" className="exm-3d-sharebtn" onClick={handleShare}>
            {copiedToast ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedToast ? "Copied" : "Share"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
