"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  Box,
  MapPin,
  Eye,
  Grid3X3,
  Columns3,
  Maximize2,
  Minimize2,
  DoorOpen,
  RotateCcw,
} from "lucide-react";
import type { ExamRoomDetail } from "./ExamRoomColumnsModal";

export type RoomViewTab = "room" | "mycols" | "pov" | "plan" | "columns";

interface ExamRoom3DViewerProps {
  room: ExamRoomDetail;
  tab: RoomViewTab;
  onTabChange: (tab: RoomViewTab) => void;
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
  tab,
  onTabChange,
  courseName,
  courseCode,
  sectionLabel,
  teacherCode,
  dateStr,
  timeStr,
}: ExamRoom3DViewerProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [expanded, setExpanded] = useState(false);
  const [selectedCol, setSelectedCol] = useState<number>(0);
  const [infoTitle, setInfoTitle] = useState("Your columns are highlighted in blue & gold");
  const [infoText, setInfoText] = useState(
    "Tap any desk or column in the room to see its seat details and course info."
  );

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

  const stateRef = useRef({
    tab: "room" as RoomViewTab,
    touched: false,
  });
  stateRef.current.tab = tab;

  const sceneApiRef = useRef<{
    flyTo: (pos: THREE.Vector3, target: THREE.Vector3, dur?: number) => void;
    resize: () => void;
    highlightCol: (col: number) => void;
    setAutoRotate: (on: boolean) => void;
    dims: { W: number; D: number; H: number };
    seatPos: Record<string, { x: number; z: number; mine: boolean }>;
  } | null>(null);

  useEffect(() => {
    setSelectedCol(0);
    setInfoTitle("Your columns are highlighted in blue & gold");
    setInfoText("Tap any desk or column in the room to see its seat details and course info.");
  }, [room.room]);

  // Build Three.js Scene matching diusync-3d-exam-room.html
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
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    stage.insertBefore(renderer.domElement, stage.firstChild);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);
    camera.position.set(16, 15, 20);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3.2;
    controls.maxDistance = 30;
    controls.maxPolarAngle = 1.48;
    controls.minPolarAngle = 0.12;
    controls.target.set(0, 0.4, 0.4);
    controls.autoRotate = !reduced;
    controls.autoRotateSpeed = 0.65;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8fa5c4, 0.95));
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.1);
    sun.position.set(9, 14, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0004;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xdbe8ff, 0.55);
    fill.position.set(-8, 7, -6);
    scene.add(fill);

    const mat = (c: number, r = 0.75) =>
      new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.04 });

    // Exact prototype material palette
    const M = {
      floorEdge: mat(0xb9c6da, 0.9),
      wall: mat(0xe8edf5, 0.95),
      wallSide: mat(0xdde5f0, 0.95),
      skirt: mat(0x0d1b31, 0.8),
      door: mat(0x9a6432, 0.7),
      doorDark: mat(0x7c4f24, 0.7),
      boardFrame: mat(0x8b98ad, 0.45),
      podium: mat(0x5b4632, 0.65),
      podiumTop: mat(0x75593d, 0.6),
      metal: mat(0x66748c, 0.4),
      deskMine: mat(0x2b6ff2, 0.42),
      deskOther: mat(0xd9cdb4, 0.8),
      chairMine: mat(0xf0b43c, 0.5),
      chairOther: mat(0x7d8aa0, 0.65),
      paper: mat(0xffffff, 0.9),
      gold: mat(0xf0b43c, 0.35),
      navy: mat(0x0d1b31, 0.55),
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
        g.fillStyle = "#eef1f6";
        g.fillRect(0, 0, 512, 512);
        g.strokeStyle = "#ccd6e4";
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
        g.fillStyle = "rgba(43,111,242,0.045)";
        g.fillRect(0, 0, 128, 128);
        g.fillRect(256, 256, 128, 128);
        g.fillRect(128, 384, 128, 128);
      });

    const boardTexture = () =>
      canvasTexture(1024, 384, (g, w) => {
        g.fillStyle = "#fdfefe";
        g.fillRect(0, 0, w, 384);
        g.fillStyle = "#0d1b31";
        g.font = "800 44px system-ui, sans-serif";
        g.textAlign = "center";
        const title = courseName.length > 34 ? `${courseName.slice(0, 32)}…` : courseName;
        g.fillText(title || "Exam Seat Plan", w / 2, 86);
        g.fillStyle = "#d99a1f";
        g.fillRect(w / 2 - 190, 112, 380, 7);
        g.fillStyle = "#5b6b84";
        g.font = "700 32px system-ui, sans-serif";
        g.fillText(
          `${courseCode ? `${courseCode} · ` : ""}${sectionLabel}${teacherCode ? ` · ${teacherCode}` : ""}`,
          w / 2,
          182
        );
        g.font = "600 28px system-ui, sans-serif";
        g.fillStyle = "#8494ab";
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
        g.fillStyle = mine ? "#f0b43c" : "#5b6b84";
        g.fill();
        g.fillStyle = mine ? "#0d1b31" : "#ffffff";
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

    const front = addBox(new THREE.BoxGeometry(W, H, 0.18), M.wall, 0, H / 2, -D / 2 - 0.09, roomGroup, false);
    front.receiveShadow = true;
    const left = addBox(new THREE.BoxGeometry(0.18, H, D), M.wallSide, -W / 2 - 0.09, H / 2, 0, roomGroup, false);
    left.receiveShadow = true;
    addBox(new THREE.BoxGeometry(W, 0.22, 0.05), M.skirt, 0, 0.11, -D / 2 + 0.03, roomGroup, false);
    addBox(new THREE.BoxGeometry(0.05, 0.22, D), M.skirt, -W / 2 + 0.03, 0.11, 0, roomGroup, false);
    addBox(new THREE.BoxGeometry(W, 0.09, 0.03), M.gold, 0, H - 0.35, -D / 2 + 0.02, roomGroup, false);

    const bw = Math.min(W * 0.52, 6.4);
    addBox(new THREE.BoxGeometry(bw + 0.16, 1.86, 0.07), M.boardFrame, 0.4, 1.95, -D / 2 + 0.05, roomGroup, false);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(bw, 1.72),
      new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.3 })
    );
    board.position.set(0.4, 1.95, -D / 2 + 0.1);
    roomGroup.add(board);
    addBox(new THREE.BoxGeometry(bw * 0.7, 0.05, 0.12), M.boardFrame, 0.4, 0.98, -D / 2 + 0.12, roomGroup, false);

    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 32), M.navy);
    clock.rotation.x = Math.PI / 2;
    clock.position.set(-W / 2 + 1.1, 2.9, -D / 2 + 0.08);
    roomGroup.add(clock);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), M.paper);
    face.position.set(-W / 2 + 1.1, 2.9, -D / 2 + 0.12);
    roomGroup.add(face);

    const doorZ = -D / 2 + 1.35;
    addBox(new THREE.BoxGeometry(0.08, 2.5, 1.14), M.doorDark, -W / 2 + 0.03, 1.25, doorZ, roomGroup, false);
    addBox(new THREE.BoxGeometry(0.06, 2.34, 0.98), M.door, -W / 2 + 0.07, 1.17, doorZ, roomGroup, false);
    addBox(new THREE.BoxGeometry(0.04, 0.72, 0.62), M.doorDark, -W / 2 + 0.11, 1.72, doorZ, roomGroup, false);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), M.gold);
    knob.position.set(-W / 2+0.16, 1.1, doorZ + 0.36);
    roomGroup.add(knob);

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

    const pod = new THREE.Group();
    pod.position.set(0.4, 0, -D / 2 + 1.55);
    roomGroup.add(pod);
    addBox(new THREE.BoxGeometry(0.72, 1.08, 0.55), M.podium, 0, 0.54, 0, pod);
    const ptop = addBox(new THREE.BoxGeometry(0.86, 0.06, 0.68), M.podiumTop, 0, 1.13, 0, pod);
    ptop.rotation.x = -0.14;
    const ppaper = addBox(new THREE.BoxGeometry(0.5, 0.03, 0.36), M.paper, 0, 1.19, 0.02, pod, false);
    ppaper.rotation.x = -0.14;

    const seatMeshes: THREE.Object3D[] = [];
    const colStrips: Record<number, THREE.Mesh> = {};
    const seatPos: Record<string, { x: number; z: number; mine: boolean }> = {};

    for (let col = 1; col <= cols; col++) {
      const cx = seatXZ(col, 1).x;
      const colMine = mineCols.includes(col);
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, rows * ROW_GAP + 0.7),
        new THREE.MeshBasicMaterial({
          color: colMine ? 0xf0b43c : 0x8fa2bd,
          transparent: true,
          opacity: colMine ? 0.2 : 0.07,
          depthWrite: false,
        })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(cx, 0.012, 0.55);
      strip.userData = { col, baseOpacity: colMine ? 0.2 : 0.07 };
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

    // Row labels (R1..RN)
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

    let tween: {
      t0: number;
      dur: number;
      p0: THREE.Vector3;
      p1: THREE.Vector3;
      g0: THREE.Vector3;
      g1: THREE.Vector3;
    } | null = null;

    const flyTo = (pos: THREE.Vector3, target: THREE.Vector3, dur = 950) => {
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

    const highlightCol = (col: number) => {
      Object.keys(colStrips).forEach((k) => {
        const s = colStrips[Number(k)];
        (s.material as THREE.MeshBasicMaterial).opacity =
          Number(k) === col ? 0.42 : (s.userData.baseOpacity as number);
      });
    };

    sceneApiRef.current = {
      flyTo,
      resize,
      highlightCol,
      setAutoRotate: (on: boolean) => {
        controls.autoRotate = !reduced && on;
      },
      dims: { W, D, H },
      seatPos,
    };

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
          setInfoTitle(`Column ${col} · Row ${row} — your section`);
          setInfoText(
            `${sectionLabel} · ${courseName} · Room ${room.room}. ${seatCount} seats in this column belong to your section.`
          );
        } else if (seatCount > 0) {
          setInfoTitle(`Column ${col} · ${sectionLabel} · ${seatCount} seats`);
          setInfoText(
            `${courseName} — your section's column, marked with gold chairs and blue desks (Rows 1–${seatCount}).`
          );
        } else {
          setInfoTitle(`Column ${col} · Other Section`);
          setInfoText(
            `This column belongs to another section. Your columns: ${
              mineCols.length > 0 ? mineCols.map((c) => `Col-${c}`).join(", ") : "—"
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

    const portrait = stage.clientWidth < stage.clientHeight * 1.05;
    const dist = portrait ? 1.38 : 1.1;
    flyTo(
      new THREE.Vector3(W * 0.78 * dist, W * 0.72 * dist, D * 0.92 * dist),
      new THREE.Vector3(0, 0.3, 0.5),
      950
    );

    let rafId = 0;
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
      controls.update();
      renderer.render(scene, camera);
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
  useEffect(() => {
    const api = sceneApiRef.current;
    const stage = stageRef.current;
    if (!api || !stage) return;

    setTimeout(() => api.resize(), 40);

    if (tab === "room") {
      const portrait = stage.clientWidth < stage.clientHeight * 1.05;
      const dist = portrait ? 1.38 : 1.1;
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
    } else if (tab === "mycols") {
      const cols = roomConfig.mineCols.length > 0 ? roomConfig.mineCols : [2];
      const midCol = cols[Math.floor(cols.length / 2)];
      const midRow = Math.ceil(roomConfig.rows / 2);
      const mp = api.seatPos[`${midCol},${midRow}`];
      if (mp) {
        api.flyTo(
          new THREE.Vector3(mp.x + 4.6, 5.6, mp.z + 7.4),
          new THREE.Vector3(mp.x - 0.6, 0.5, mp.z - 0.4)
        );
      }
    } else if (tab === "pov") {
      const cols = roomConfig.mineCols.length > 0 ? roomConfig.mineCols : [2];
      const seat = {
        col: cols[Math.min(1, cols.length - 1)],
        row: Math.min(3, roomConfig.rows),
      };
      const p = api.seatPos[`${seat.col},${seat.row}`];
      if (p) {
        api.flyTo(
          new THREE.Vector3(p.x, 1.32, p.z + 0.72),
          new THREE.Vector3(0.4, 1.75, -api.dims.D / 2),
          1150
        );
      }
    } else {
      api.setAutoRotate(false);
    }
  }, [tab, roomConfig]);

  const toggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    setTimeout(() => sceneApiRef.current?.resize(), 60);
  };

  return (
    <div className="exm-p-stagecol">
      <div className="exm-p-card exm-p-stagecard">
        <div
          ref={stageRef}
          className={`exm-p-stage ${expanded ? "expanded" : ""} ${tab === "plan" ? "showplan" : ""}`}
        >
          <div className="exm-p-badges">
            <span className="exm-p-badge">
              <DoorOpen className="w-4 h-4" />
              Room {room.room}
            </span>
            {roomConfig.mineCols.length > 0 && (
              <span className="exm-p-badge gold">
                Your Col {roomConfig.mineCols.join(", ")}
              </span>
            )}
            <div className="exm-p-stage-actions">
              {tab !== "plan" && (
                <button
                  type="button"
                  className="exm-p-expandbtn"
                  onClick={() => {
                    onTabChange(tab);
                    const api = sceneApiRef.current;
                    const stage = stageRef.current;
                    if (api && stage && tab === "room") {
                      const portrait = stage.clientWidth < stage.clientHeight * 1.05;
                      const dist = portrait ? 1.38 : 1.1;
                      api.flyTo(
                        new THREE.Vector3(
                          api.dims.W * 0.78 * dist,
                          api.dims.W * 0.72 * dist,
                          api.dims.D * 0.92 * dist
                        ),
                        new THREE.Vector3(0, 0.3, 0.5)
                      );
                    }
                  }}
                  aria-label="Reset camera view"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                className="exm-p-expandbtn"
                onClick={toggleExpand}
                aria-label={expanded ? "Exit fullscreen 3D view" : "Expand 3D view fullscreen"}
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="exm-p-hint">
            {tab === "pov"
              ? "Drag to look around · Pinch to zoom"
              : tab === "mycols"
              ? "Your section is blue & gold · Tap any seat"
              : "Drag to rotate · Pinch or scroll to zoom · Tap a seat"}
          </div>

          {tab === "plan" && (
            <div className="exm-p-topplan">
              <div className="exm-p-boardbar">WHITEBOARD</div>
              <div className="exm-p-planwrap">
                <div className="exm-p-doorcol">
                  <div className="exm-p-door">DOOR</div>
                </div>
                <div
                  className="exm-p-plangrid"
                  style={{ gridTemplateColumns: `repeat(${roomConfig.cols}, 1fr)` }}
                >
                  {Array.from({ length: roomConfig.rows }, (_, ri) => {
                    const r = ri + 1;
                    return Array.from({ length: roomConfig.cols }, (__, ci) => {
                      const c = ci + 1;
                      const mine = isMineSeat(c, r);
                      const isSel = selectedCol === c && mine;
                      return (
                        <button
                          type="button"
                          key={`${c}-${r}`}
                          className={`exm-p-planseat ${mine ? "mine" : ""} ${isSel ? "exact" : ""}`}
                          title={`Column ${c} Row ${r}`}
                          onClick={() => {
                            setSelectedCol(c);
                            sceneApiRef.current?.highlightCol(c);
                            setInfoTitle(`Column ${c} · Row ${r}`);
                            setInfoText(
                              mine
                                ? `${sectionLabel} · ${courseName} · Room ${room.room}`
                                : `Column ${c} belongs to another section.`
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
                className="exm-p-plancols"
                style={{ gridTemplateColumns: `repeat(${roomConfig.cols}, 1fr)` }}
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

        {/* Tucked Info Card matching prototype */}
        <div className="exm-p-infocard">
          <div className="exm-p-infodot">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3>{infoTitle}</h3>
            <p>{infoText}</p>
          </div>
        </div>
      </div>

      {/* Prototype Floating Navy & Gold Tabbar */}
      <nav className="exm-p-tabbar" role="tablist" aria-label="Room views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "room"}
          className="exm-p-tab"
          onClick={() => onTabChange("room")}
        >
          <Box className="w-[18px] h-[18px]" />
          <span>3D Room</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "mycols"}
          className="exm-p-tab"
          onClick={() => onTabChange("mycols")}
        >
          <MapPin className="w-[18px] h-[18px]" />
          <span>My Cols</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "pov"}
          className="exm-p-tab"
          onClick={() => onTabChange("pov")}
        >
          <Eye className="w-[18px] h-[18px]" />
          <span>Front POV</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "plan"}
          className="exm-p-tab"
          onClick={() => onTabChange("plan")}
        >
          <Grid3X3 className="w-[18px] h-[18px]" />
          <span>Top Plan</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "columns"}
          className="exm-p-tab"
          onClick={() => onTabChange("columns")}
        >
          <Columns3 className="w-[18px] h-[18px]" />
          <span>Columns</span>
        </button>
      </nav>
    </div>
  );
}
