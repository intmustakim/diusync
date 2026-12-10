"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import {
  X,
  Download,
  Copy,
  Wand2,
  Upload,
  RotateCcw,
  Loader2,
  Sparkles,
  Image as ImageIcon,
  SlidersHorizontal,
  Move,
  CheckCircle2,
  Type,
  Palette,
  Save,
  Layers,
  ZoomIn,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { normalizeMediaUrl } from "@/lib/utils";
import { auth } from "@/lib/firebase";
import type { Contributor } from "@/lib/types";
import {
  type ContributorPosterDraft,
  type DraggablePosterLayer,
  type PosterAccentMood,
  type PosterColorVersion,
  contributorToPosterDraft,
  hitTestPosterLayer,
  loadPosterImage,
  preloadBrandImages,
  renderContributorCardToCanvas,
  upscalePortraitImage,
} from "@/lib/contributor-card-poster";

const STORAGE_KEY_PREFIX = "diusync-card-studio-v1:";

const ACCENT_MOODS: Array<{ id: PosterAccentMood; label: string; dot: string }> = [
  { id: "champagne", label: "Champagne Gold", dot: "#e5dccb" },
  { id: "emerald", label: "Emerald Sync", dot: "#22c55e" },
  { id: "cobalt", label: "Cobalt Blue", dot: "#3b82f6" },
  { id: "rose", label: "Rose Quartz", dot: "#ec4899" },
];

const PERSISTED_SETTING_KEYS = [
  "colorVersion",
  "accentMood",
  "portraitZoom",
  "portraitOffsetX",
  "portraitOffsetY",
  "bottomFade",
  "portraitEnhance",
  "showRings",
  "ringStrokeWidth",
  "ringScale",
  "nameOffsetX",
  "nameOffsetY",
  "nameScale",
  "logoTileOffsetX",
  "logoTileOffsetY",
  "logoTileScale",
  "watermarkOffsetX",
  "watermarkOffsetY",
  "watermarkScale",
  "roleOffsetY",
  "roleScale",
  "orbsOffsetY",
  "orbsSpreadX",
  "footerLogoScale",
  "showUiChips",
  "showHeartOrbs",
] as const satisfies ReadonlyArray<keyof ContributorPosterDraft>;

type PersistedStudioSettings = Pick<
  ContributorPosterDraft,
  (typeof PERSISTED_SETTING_KEYS)[number]
>;

function extractPersistedSettings(draft: ContributorPosterDraft): PersistedStudioSettings {
  return {
    colorVersion: draft.colorVersion,
    accentMood: draft.accentMood,
    portraitZoom: draft.portraitZoom,
    portraitOffsetX: draft.portraitOffsetX,
    portraitOffsetY: draft.portraitOffsetY,
    bottomFade: draft.bottomFade,
    portraitEnhance: draft.portraitEnhance,
    showRings: draft.showRings,
    ringStrokeWidth: draft.ringStrokeWidth,
    ringScale: draft.ringScale,
    nameOffsetX: draft.nameOffsetX,
    nameOffsetY: draft.nameOffsetY,
    nameScale: draft.nameScale,
    logoTileOffsetX: draft.logoTileOffsetX,
    logoTileOffsetY: draft.logoTileOffsetY,
    logoTileScale: draft.logoTileScale,
    watermarkOffsetX: draft.watermarkOffsetX,
    watermarkOffsetY: draft.watermarkOffsetY,
    watermarkScale: draft.watermarkScale,
    roleOffsetY: draft.roleOffsetY,
    roleScale: draft.roleScale,
    orbsOffsetY: draft.orbsOffsetY,
    orbsSpreadX: draft.orbsSpreadX,
    footerLogoScale: draft.footerLogoScale,
    showUiChips: draft.showUiChips,
    showHeartOrbs: draft.showHeartOrbs,
  };
}

function readSavedMemberSettings(memberId: string): Partial<PersistedStudioSettings> | null {
  if (typeof window === "undefined" || !memberId) return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${memberId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;
    const clean: Partial<PersistedStudioSettings> = {};
    for (const key of PERSISTED_SETTING_KEYS) {
      if (key in parsed && parsed[key] !== undefined) {
        (clean as Record<string, unknown>)[key] = parsed[key];
      }
    }
    return clean;
  } catch {
    return null;
  }
}

function writeSavedMemberSettings(memberId: string, draft: ContributorPosterDraft) {
  if (typeof window === "undefined" || !memberId) return;
  try {
    const settingsOnly = extractPersistedSettings(draft);
    window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${memberId}`, JSON.stringify(settingsOnly));
  } catch {
    // ignore storage quota errors
  }
}

interface ContributorCardStudioProps {
  isOpen: boolean;
  onClose: () => void;
  contributors: Contributor[];
  initialContributor?: Contributor | null;
}

type StudioTab = "design" | "content" | "layout";

const POSTER_FONT_LINK_ID = "diusync-poster-studio-fonts";

const DRAG_LAYERS: Array<{ id: "auto" | DraggablePosterLayer; label: string }> = [
  { id: "auto", label: "Auto Pick" },
  { id: "portrait", label: "Portrait" },
  { id: "name", label: "Name Pill" },
  { id: "logoTile", label: "App Tile" },
  { id: "watermark", label: "SYNC Text" },
  { id: "role", label: "Role Block" },
  { id: "orbs", label: "3D Orbs" },
];

function ensurePosterFontsLoaded(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (!document.getElementById(POSTER_FONT_LINK_ID)) {
    const link = document.createElement("link");
    link.id = POSTER_FONT_LINK_ID;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Geist:wght@500;600;700&display=swap";
    document.head.appendChild(link);
  }
  return Promise.all([
    document.fonts.ready,
    document.fonts.load('800 104px "Bricolage Grotesque"').catch(() => []),
    document.fonts.load('800 48px "Bricolage Grotesque"').catch(() => []),
    document.fonts.load('700 18px "Bricolage Grotesque"').catch(() => []),
    document.fonts.load('700 14px "Bricolage Grotesque"').catch(() => []),
  ])
    .then(() => undefined)
    .catch(() => undefined);
}

export function ContributorCardStudio({
  isOpen,
  onClose,
  contributors,
  initialContributor,
}: ContributorCardStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cutoutCacheRef = useRef<Record<string, string>>({});
  const customFileRef = useRef<File | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    layer: DraggablePosterLayer;
    startClientX: number;
    startClientY: number;
    snapshot: ContributorPosterDraft;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<StudioTab>("design");
  const [dragLayerMode, setDragLayerMode] = useState<"auto" | DraggablePosterLayer>("auto");
  const [activeDragLayer, setActiveDragLayer] = useState<DraggablePosterLayer | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const [draft, setDraft] = useState<ContributorPosterDraft>(() =>
    contributorToPosterDraft(initialContributor || contributors[0])
  );
  const [skillsText, setSkillsText] = useState<string>(() =>
    contributorToPosterDraft(initialContributor || contributors[0]).uiChips.join(", ")
  );

  const [portraitImg, setPortraitImg] = useState<HTMLImageElement | null>(null);
  const [brandImgs, setBrandImgs] = useState<{
    logo: HTMLImageElement | null;
    crest: HTMLImageElement | null;
  }>({ logo: null, crest: null });

  const [loadingPortrait, setLoadingPortrait] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [upscaling, setUpscaling] = useState(false);
  const [bgStatus, setBgStatus] = useState("");
  const [isCutoutActive, setIsCutoutActive] = useState(false);
  const [isUpscaled, setIsUpscaled] = useState(false);
  const [exportSize, setExportSize] = useState<1440 | 2160>(1440);
  const [fontsReady, setFontsReady] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const cache = cutoutCacheRef.current;
    return () => {
      Object.values(cache).forEach((u) => {
        if (u.startsWith("blob:")) URL.revokeObjectURL(u);
      });
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    ensurePosterFontsLoaded().then(() => {
      if (!cancelled) setFontsReady(true);
    });
    preloadBrandImages().then((imgs) => {
      if (!cancelled) setBrandImgs(imgs);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const runCutoutForSource = useCallback(
    async (sourceUrl: string, file?: File | null, silent = false) => {
      if (!sourceUrl && !file) return;

      const cacheKey = file ? `file:${file.name}:${file.size}` : sourceUrl;
      if (!file && cutoutCacheRef.current[cacheKey]) {
        setDraft((prev) => ({ ...prev, imageUrl: cutoutCacheRef.current[cacheKey] }));
        setIsCutoutActive(true);
        return;
      }

      setRemovingBg(true);
      setBgStatus("Removing background...");

      try {
        const token = await auth.currentUser?.getIdToken();
        const authHeaders: Record<string, string> = token
          ? { Authorization: `Bearer ${token}` }
          : {};
        let res: Response;
        if (file) {
          const fd = new FormData();
          fd.append("file", file);
          res = await fetch("/api/admin/remove-bg", {
            method: "POST",
            headers: authHeaders,
            body: fd,
          });
        } else {
          res = await fetch("/api/admin/remove-bg", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...authHeaders },
            body: JSON.stringify({ imageUrl: sourceUrl }),
          });
        }

        if (res.ok) {
          const pngBlob = await res.blob();
          const url = URL.createObjectURL(pngBlob);
          cutoutCacheRef.current[cacheKey] = url;
          setDraft((prev) => ({ ...prev, imageUrl: url }));
          setIsCutoutActive(true);
          if (!silent) toast.success("Background removed cleanly!");
          return;
        }

        setBgStatus("Preparing browser cutout...");
        const fetchTarget = file
          ? URL.createObjectURL(file)
          : sourceUrl.startsWith("/") || sourceUrl.startsWith("data:") || sourceUrl.startsWith("blob:")
            ? sourceUrl
            : `/api/image?url=${encodeURIComponent(sourceUrl)}`;

        const imgRes = await fetch(fetchTarget);
        if (!imgRes.ok) throw new Error("Unable to read image source.");
        const rawBlob = await imgRes.blob();
        if (file && fetchTarget.startsWith("blob:")) {
          URL.revokeObjectURL(fetchTarget);
        }

        // Normalize image to clean PNG <= 1500px for reliable WASM inference
        const srcBlob = await new Promise<Blob>((resolve) => {
          const objUrl = URL.createObjectURL(rawBlob);
          const img = new Image();
          img.onload = () => {
            const maxDim = 1500;
            const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
            const w = Math.max(1, Math.round(img.naturalWidth * scale));
            const h = Math.max(1, Math.round(img.naturalHeight * scale));
            const cv = document.createElement("canvas");
            cv.width = w;
            cv.height = h;
            const ctx = cv.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, w, h);
              cv.toBlob((out) => {
                URL.revokeObjectURL(objUrl);
                resolve(out || rawBlob);
              }, "image/png");
            } else {
              URL.revokeObjectURL(objUrl);
              resolve(rawBlob);
            }
          };
          img.onerror = () => {
            URL.revokeObjectURL(objUrl);
            resolve(rawBlob);
          };
          img.src = objUrl;
        });

        const { removeBackground } = await import("@imgly/background-removal");
        const imlyConfig = {
          publicPath: "https://staticimgly.com/@imgly/background-removal-data/1.7.0/dist/",
          device: "cpu" as const,
          output: { format: "image/png" as const },
          progress: (key: string, current: number, total: number) => {
            if (total > 0) {
              const pct = Math.min(100, Math.round((current / total) * 100));
              const label = key.includes("fetch") ? "Loading AI" : "Cutting out";
              setBgStatus(`${label} ${pct}%`);
            }
          },
        };

        let cutoutBlob: Blob;
        try {
          cutoutBlob = await removeBackground(srcBlob, {
            ...imlyConfig,
            model: "isnet_fp16",
          });
        } catch {
          cutoutBlob = await removeBackground(srcBlob, {
            ...imlyConfig,
            model: "isnet_quint8",
          });
        }

        const url = URL.createObjectURL(cutoutBlob);
        cutoutCacheRef.current[cacheKey] = url;
        setDraft((prev) => ({ ...prev, imageUrl: url }));
        setIsCutoutActive(true);
        if (!silent) toast.success("Background removed cleanly!");
      } catch (err) {
        console.warn("Background removal error:", err);
        setIsCutoutActive(false);
        if (!silent) {
          const msg = err instanceof Error ? err.message : "";
          toast.error(
            msg
              ? `Background removal failed (${msg}). You can still upload a pre-cut transparent PNG.`
              : "Background removal failed. You can still upload a pre-cut transparent PNG."
          );
        }
      } finally {
        setRemovingBg(false);
        setBgStatus("");
      }
    },
    []
  );

  const loadMemberIntoStudio = useCallback(
    (member: Contributor) => {
      customFileRef.current = null;
      setSelectedId(member.id);
      const baseDraft = contributorToPosterDraft(member);
      const saved = readSavedMemberSettings(member.id);
      const nextDraft: ContributorPosterDraft = saved
        ? { ...baseDraft, ...saved, imageUrl: baseDraft.imageUrl }
        : baseDraft;
      const cached = nextDraft.imageUrl ? cutoutCacheRef.current[nextDraft.imageUrl] : undefined;
      if (cached) {
        setDraft({ ...nextDraft, imageUrl: cached });
        setIsCutoutActive(true);
      } else {
        setDraft(nextDraft);
        setIsCutoutActive(false);
        if (nextDraft.imageUrl) {
          void runCutoutForSource(nextDraft.imageUrl, null, true);
        }
      }
      setSkillsText(nextDraft.uiChips.join(", "));
    },
    [runCutoutForSource]
  );

  // Auto-save editor settings per contributor whenever draft changes
  useEffect(() => {
    if (!isOpen || !selectedId) return;
    const timer = window.setTimeout(() => {
      writeSavedMemberSettings(selectedId, draft);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [isOpen, selectedId, draft]);

  useEffect(() => {
    if (!isOpen) return;
    const target = initialContributor || contributors[0];
    if (!target) return;
    loadMemberIntoStudio(target);
  }, [isOpen, initialContributor, contributors, loadMemberIntoStudio]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingPortrait(true);
    loadPosterImage(draft.imageUrl).then((img) => {
      if (!cancelled) {
        setPortraitImg(img);
        setLoadingPortrait(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, draft.imageUrl]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderContributorCardToCanvas(canvas, draft, {
      portrait: portraitImg,
      logo: brandImgs.logo,
      crest: brandImgs.crest,
    });
  }, [draft, portraitImg, brandImgs, fontsReady]);

  useEffect(() => {
    if (!isOpen) return;
    redraw();
  }, [isOpen, redraw]);

  const handleSelectMember = (id: string) => {
    const found = contributors.find((c) => c.id === id);
    if (!found) return;
    loadMemberIntoStudio(found);
  };

  const handleCustomPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }
    customFileRef.current = file;
    const localUrl = URL.createObjectURL(file);
    setDraft((prev) => ({ ...prev, imageUrl: localUrl }));
    setIsCutoutActive(false);
    void runCutoutForSource(localUrl, file, false);
    e.target.value = "";
  };

  const handleManualRemoveBg = () => {
    const current = contributors.find((c) => c.id === selectedId) || initialContributor;
    const rawUrl = customFileRef.current
      ? draft.imageUrl
      : contributorToPosterDraft(current).imageUrl;
    const targetUrl = rawUrl || draft.imageUrl;
    if (targetUrl && cutoutCacheRef.current[targetUrl]) {
      delete cutoutCacheRef.current[targetUrl];
    }
    setIsUpscaled(false);
    void runCutoutForSource(targetUrl, customFileRef.current, false);
  };

  const handleUpscalePortrait = async () => {
    if (!portraitImg) {
      toast.error("Load or upload a contributor portrait first.");
      return;
    }
    setUpscaling(true);
    try {
      const upscaledUrl = await upscalePortraitImage(portraitImg);
      setDraft((prev) => ({ ...prev, imageUrl: upscaledUrl, portraitEnhance: true }));
      setIsUpscaled(true);
      toast.success("Portrait upscaled 2x HD with studio clarity!");
    } catch {
      toast.error("Could not upscale portrait. Try uploading the image directly.");
    } finally {
      setUpscaling(false);
    }
  };

  const handleResetLayout = () => {
    setDraft((prev) => ({
      ...prev,
      accentMood: "champagne",
      portraitZoom: 1,
      portraitOffsetX: 0,
      portraitOffsetY: 0,
      bottomFade: 0.22,
      portraitEnhance: true,
      showRings: true,
      ringStrokeWidth: 16,
      ringScale: 1.0,
      nameOffsetX: -24,
      nameOffsetY: 0,
      nameScale: 1,
      logoTileOffsetX: 0,
      logoTileOffsetY: 0,
      logoTileScale: 1,
      watermarkOffsetX: 0,
      watermarkOffsetY: 0,
      watermarkScale: 1,
      roleOffsetY: 0,
      roleScale: 1,
      orbsOffsetY: 0,
      orbsSpreadX: 0,
      footerLogoScale: 1.0,
    }));
    toast.success("All positions & scales reset to default.");
  };

  const handleApplyLayoutToAll = () => {
    const layoutKeys = extractPersistedSettings(draft);
    contributors.forEach((member) => {
      const base = contributorToPosterDraft(member);
      writeSavedMemberSettings(member.id, {
        ...base,
        ...layoutKeys,
      });
    });
    toast.success(`Layout & visual settings applied for all ${contributors.length} contributors.`);
  };

  const handleResetPhoto = () => {
    const current = contributors.find((c) => c.id === selectedId) || initialContributor;
    if (!current) return;
    customFileRef.current = null;
    const fresh = contributorToPosterDraft(current);
    const cached = fresh.imageUrl ? cutoutCacheRef.current[fresh.imageUrl] : undefined;
    setDraft((prev) => ({
      ...prev,
      imageUrl: cached || fresh.imageUrl,
      portraitZoom: 1,
      portraitOffsetX: 0,
      portraitOffsetY: 0,
      bottomFade: 0.22,
    }));
    setIsCutoutActive(Boolean(cached));
  };

  // Interactive Pointer Drag Handlers directly on the 1:1 Canvas
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleToCanvas = 1440 / Math.max(1, rect.width);
    const cx = (e.clientX - rect.left) * scaleToCanvas;
    const cy = (e.clientY - rect.top) * scaleToCanvas;

    const layer =
      dragLayerMode === "auto" ? hitTestPosterLayer(cx, cy, draft) : dragLayerMode;

    canvas.setPointerCapture(e.pointerId);
    setActiveDragLayer(layer);
    dragStateRef.current = {
      active: true,
      layer,
      startClientX: e.clientX,
      startClientY: e.clientY,
      snapshot: { ...draft },
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = dragStateRef.current;
    const canvas = canvasRef.current;
    if (!st || !st.active || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleToCanvas = 1440 / Math.max(1, rect.width);
    const dx = Math.round((e.clientX - st.startClientX) * scaleToCanvas);
    const dy = Math.round((e.clientY - st.startClientY) * scaleToCanvas);

    setDraft((prev) => {
      switch (st.layer) {
        case "portrait":
          return {
            ...prev,
            portraitOffsetX: st.snapshot.portraitOffsetX + dx,
            portraitOffsetY: st.snapshot.portraitOffsetY + dy,
          };
        case "name":
          return {
            ...prev,
            nameOffsetX: st.snapshot.nameOffsetX + dx,
            nameOffsetY: st.snapshot.nameOffsetY + dy,
          };
        case "logoTile":
          return {
            ...prev,
            logoTileOffsetX: st.snapshot.logoTileOffsetX + dx,
            logoTileOffsetY: st.snapshot.logoTileOffsetY + dy,
          };
        case "watermark":
          return {
            ...prev,
            watermarkOffsetX: st.snapshot.watermarkOffsetX + dx,
            watermarkOffsetY: st.snapshot.watermarkOffsetY + dy,
          };
        case "role":
          return {
            ...prev,
            roleOffsetY: st.snapshot.roleOffsetY + dy,
          };
        case "orbs":
          return {
            ...prev,
            orbsSpreadX: st.snapshot.orbsSpreadX + dx,
            orbsOffsetY: st.snapshot.orbsOffsetY + dy,
          };
      }
    });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current = null;
    setActiveDragLayer(null);
  };

  const handleNudgeLayer = (dx: number, dy: number) => {
    const target: DraggablePosterLayer = dragLayerMode === "auto" ? "name" : dragLayerMode;
    setDraft((prev) => {
      switch (target) {
        case "portrait":
          return {
            ...prev,
            portraitOffsetX: prev.portraitOffsetX + dx,
            portraitOffsetY: prev.portraitOffsetY + dy,
          };
        case "name":
          return {
            ...prev,
            nameOffsetX: prev.nameOffsetX + dx,
            nameOffsetY: prev.nameOffsetY + dy,
          };
        case "logoTile":
          return {
            ...prev,
            logoTileOffsetX: prev.logoTileOffsetX + dx,
            logoTileOffsetY: prev.logoTileOffsetY + dy,
          };
        case "watermark":
          return {
            ...prev,
            watermarkOffsetX: prev.watermarkOffsetX + dx,
            watermarkOffsetY: prev.watermarkOffsetY + dy,
          };
        case "role":
          return {
            ...prev,
            roleOffsetY: prev.roleOffsetY + dy,
          };
        case "orbs":
          return {
            ...prev,
            orbsSpreadX: prev.orbsSpreadX + dx,
            orbsOffsetY: prev.orbsOffsetY + dy,
          };
      }
    });
  };

  const handleDownloadPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDownloading(true);
    try {
      await ensurePosterFontsLoaded();
      redraw();

      let targetCanvas = canvas;
      if (exportSize === 2160) {
        const hiCanvas = document.createElement("canvas");
        renderContributorCardToCanvas(
          hiCanvas,
          draft,
          { portrait: portraitImg, logo: brandImgs.logo, crest: brandImgs.crest },
          2160
        );
        targetCanvas = hiCanvas;
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        targetCanvas.toBlob((b) => resolve(b), "image/png", 1)
      );
      if (!blob) throw new Error("Failed to encode PNG");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeName = `${draft.nameLine1}_${draft.nameLine2}`
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
      a.href = url;
      a.download = `DIUSync_Card_${safeName || "Contributor"}_${exportSize}px.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`1:1 Contributor Photocard downloaded (${exportSize}×${exportSize} PNG).`);
    } catch {
      toast.error("Could not export PNG. Try uploading the photo directly if external CORS blocked canvas.");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      toast.error("Clipboard image copy is not supported in this browser.");
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) throw new Error("No blob");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success("1:1 Photocard copied to clipboard!");
    } catch {
      toast.error("Clipboard copy blocked — use Download PNG instead.");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="diu-modal-scrim"
      style={{ zIndex: 80 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="diu-modal-box w-full max-w-6xl animate-in fade-in zoom-in-95 duration-150"
        style={{ maxHeight: "94vh", display: "flex", flexDirection: "column" }}
      >
        {/* Header */}
        <div className="diu-modal-header border-b border-[var(--bd)] bg-[var(--sub)]/40">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-950 border border-white/15 shadow-sm shrink-0">
              <Sparkles className="h-4 w-4 text-amber-200" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight text-[var(--fg)] truncate">
                  Contributor Photocard Studio
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-500 shrink-0">
                  <Save className="h-2.5 w-2.5" /> Auto-saved
                </span>
              </div>
              <p className="text-[11px] text-[var(--mut)] truncate">
                Obsidian Silk Poster · Drag any layer directly or fine-tune layout, rings &amp; 2x HD portrait clarity.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="diu-bt sm shrink-0"
            style={{ width: "32px", height: "32px", padding: 0 }}
            aria-label="Close studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="diu-modal-body flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Compact Tabbed Controls */}
            <div className="lg:col-span-6 space-y-3.5">
              {/* Member Picker */}
              <div className="diu-card p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Contributor Profile ({contributors.length})
                  </label>
                  <span className="text-[10px] text-[var(--mut)] font-mono">
                    Settings auto-save per profile
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-[82px] overflow-y-auto pr-1">
                  {contributors.map((item) => {
                    const thumb = normalizeMediaUrl(item.imageUrl);
                    const active = selectedId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectMember(item.id)}
                        className={`diu-bt sm gap-1.5 transition-all ${active ? "p ring-1 ring-white/20" : "opacity-85 hover:opacity-100"}`}
                        style={{ height: "30px", fontSize: "11px", paddingLeft: thumb ? "5px" : undefined }}
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="h-4.5 w-4.5 rounded-full object-cover border border-white/25 shrink-0"
                          />
                        ) : null}
                        <span>{item.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Studio Sub-tabs */}
              <div className="diu-psr-tabs">
                <button
                  type="button"
                  onClick={() => setActiveTab("design")}
                  className={`diu-psr-tab-btn ${activeTab === "design" ? "active" : ""}`}
                >
                  <Palette className="h-3.5 w-3.5 inline mr-1.5" />
                  Photo &amp; Style
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("content")}
                  className={`diu-psr-tab-btn ${activeTab === "content" ? "active" : ""}`}
                >
                  <Type className="h-3.5 w-3.5 inline mr-1.5" />
                  Text &amp; Badges
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("layout")}
                  className={`diu-psr-tab-btn ${activeTab === "layout" ? "active" : ""}`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 inline mr-1.5" />
                  Move &amp; Scale
                </button>
              </div>

              {/* Tab 1: Photo & Style */}
              {activeTab === "design" && (
                <div className="space-y-3.5">
                  <div className="diu-card p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-[var(--fg)] flex flex-wrap items-center gap-1.5">
                        Portrait Cutout &amp; Upscaler
                        {isCutoutActive && !removingBg && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500">
                            <CheckCircle2 className="h-3 w-3" /> Cutout Ready
                          </span>
                        )}
                        {isUpscaled && !upscaling && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-400">
                            <Sparkles className="h-3 w-3" /> 2x HD Upscaled
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsUpscaled(false);
                          handleResetPhoto();
                        }}
                        className="diu-bt sm"
                        style={{ height: "28px", fontSize: "11px" }}
                      >
                        <RotateCcw className="h-3 w-3" /> Reset Photo
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={removingBg || loadingPortrait || upscaling}
                        onClick={handleManualRemoveBg}
                        className="diu-bt p sm justify-center"
                        style={{ height: "36px", fontSize: "11.5px" }}
                      >
                        {removingBg ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        <span>{removingBg ? bgStatus || "Removing..." : "Remove BG"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={upscaling || removingBg || loadingPortrait || !portraitImg}
                        onClick={handleUpscalePortrait}
                        className="diu-bt sm justify-center"
                        style={{ height: "36px", fontSize: "11.5px" }}
                      >
                        {upscaling ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ZoomIn className="h-3.5 w-3.5" />
                        )}
                        <span>{upscaling ? "Upscaling..." : "Upscale 2x HD"}</span>
                      </button>

                      <label
                        className="diu-bt sm cursor-pointer justify-center"
                        style={{ height: "36px", fontSize: "11.5px" }}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            setIsUpscaled(false);
                            handleCustomPhotoUpload(e);
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--fg)] pt-0.5">
                      <input
                        type="checkbox"
                        checked={draft.portraitEnhance !== false}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, portraitEnhance: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-[var(--bd)]"
                      />
                      Studio Portrait Clarity &amp; Color Pop
                    </label>
                  </div>

                  <div className="diu-card p-3.5 space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-[var(--fg)] block">
                        Template Color Version
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            {
                              id: "website",
                              label: "DIUSync Website Color",
                              dots: ["#0f172a", "#3b82f6", "#f8fafc"],
                            },
                            {
                              id: "champagne",
                              label: "Champagne Gold",
                              dots: ["#1c1c1a", "#e5dccb", "#f2ece0"],
                            },
                          ] as Array<{ id: PosterColorVersion; label: string; dots: string[] }>
                        ).map((ver) => {
                          const active = (draft.colorVersion || "website") === ver.id;
                          return (
                            <button
                              key={ver.id}
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({ ...p, colorVersion: ver.id }))
                              }
                              className={`diu-bt sm justify-between gap-2 ${active ? "p" : ""}`}
                              style={{ height: "34px", fontSize: "11.5px" }}
                            >
                              <span className="truncate">{ver.label}</span>
                              <span className="flex items-center -space-x-1 shrink-0">
                                {ver.dots.map((hex) => (
                                  <span
                                    key={hex}
                                    className="h-3 w-3 rounded-full border border-white/30"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <label className="text-[11px] font-bold text-[var(--fg)] block">
                        Studio Rim Lighting &amp; Accent Mood
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {ACCENT_MOODS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setDraft((p) => ({ ...p, accentMood: m.id }))}
                            className={`diu-bt sm justify-start gap-1.5 ${
                              draft.accentMood === m.id ? "p" : ""
                            }`}
                            style={{ height: "32px", fontSize: "11px" }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/25"
                              style={{ backgroundColor: m.dot }}
                            />
                            <span className="truncate">{m.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-[var(--fg)] pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.showUiChips}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, showUiChips: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-[var(--bd)]"
                        />
                        Show Skill Pills
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.showHeartOrbs}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, showHeartOrbs: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-[var(--bd)]"
                        />
                        Show 3D Accent Orbs
                      </label>
                    </div>

                    <label className="space-y-1.5 block text-xs text-[var(--mut)] pt-1">
                      <div className="flex justify-between font-semibold">
                        <span>Bottom Logos Size (Transparent BG)</span>
                        <span className="font-mono text-[var(--fg)]">
                          {draft.footerLogoScale.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.6}
                        max={1.65}
                        step={0.05}
                        value={draft.footerLogoScale}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            footerLogoScale: parseFloat(e.target.value),
                          }))
                        }
                        className="w-full accent-[var(--fg)]"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Tab 2: Text & Badges */}
              {activeTab === "content" && (
                <div className="diu-card p-3.5 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Top Left Kicker
                      </label>
                      <input
                        type="text"
                        value={draft.topKicker}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, topKicker: e.target.value.toUpperCase() }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Dept &amp; Batch Pill
                      </label>
                      <input
                        type="text"
                        value={draft.metaChip}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, metaChip: e.target.value }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Name Line 1
                      </label>
                      <input
                        type="text"
                        value={draft.nameLine1}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, nameLine1: e.target.value }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Name Line 2
                      </label>
                      <input
                        type="text"
                        value={draft.nameLine2}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, nameLine2: e.target.value }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Role Headline 1
                      </label>
                      <input
                        type="text"
                        value={draft.roleLine1}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, roleLine1: e.target.value }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Role Headline 2
                      </label>
                      <input
                        type="text"
                        value={draft.roleLine2}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, roleLine2: e.target.value }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Bg Wordmark (e.g. SYNC)
                      </label>
                      <input
                        type="text"
                        value={draft.watermarkWord}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, watermarkWord: e.target.value.toUpperCase() }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Brand Tag
                      </label>
                      <input
                        type="text"
                        value={draft.brandTag}
                        onChange={(e) => setDraft((p) => ({ ...p, brandTag: e.target.value }))}
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Footer Left Label
                      </label>
                      <input
                        type="text"
                        value={draft.footerLeft}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, footerLeft: e.target.value.toUpperCase() }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--mut)]">
                        Footer Right Label
                      </label>
                      <input
                        type="text"
                        value={draft.footerRight}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, footerRight: e.target.value.toUpperCase() }))
                        }
                        className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[var(--mut)]">
                      Skill / Focus Pills (comma separated)
                    </label>
                    <input
                      type="text"
                      value={skillsText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSkillsText(val);
                        setDraft((p) => ({
                          ...p,
                          uiChips: val
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .slice(0, 4),
                        }));
                      }}
                      className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>
                </div>
              )}

              {/* Tab 3: Full Element Positioning & Scale */}
              {activeTab === "layout" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                      Move &amp; Resize Every Element
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleApplyLayoutToAll}
                        className="diu-bt sm"
                        style={{ height: "26px", fontSize: "11px" }}
                      >
                        <Layers className="h-3 w-3" /> Apply Layout to All
                      </button>
                      <button
                        type="button"
                        onClick={handleResetLayout}
                        className="diu-bt sm"
                        style={{ height: "26px", fontSize: "11px" }}
                      >
                        <RotateCcw className="h-3 w-3" /> Reset All
                      </button>
                    </div>
                  </div>

                  {/* 01 · Portrait */}
                  <div className="diu-card p-3 space-y-2.5">
                    <div className="text-[11px] font-bold text-[var(--fg)] flex items-center gap-1.5">
                      <span className="inline-flex h-4 px-1.5 items-center justify-center rounded bg-[var(--sub)] border border-[var(--bd)] font-mono text-[9.5px] text-[var(--mut)]">
                        01
                      </span>
                      Portrait Photo
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[11px] text-[var(--mut)]">
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Zoom</span>
                          <span className="font-mono text-[var(--fg)]">{draft.portraitZoom.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.65}
                          max={1.45}
                          step={0.02}
                          value={draft.portraitZoom}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, portraitZoom: parseFloat(e.target.value) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Bottom Fade</span>
                          <span className="font-mono text-[var(--fg)]">{Math.round(draft.bottomFade * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0.08}
                          max={0.44}
                          step={0.02}
                          value={draft.bottomFade}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, bottomFade: parseFloat(e.target.value) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Left / Right (X)</span>
                          <span className="font-mono text-[var(--fg)]">{draft.portraitOffsetX}px</span>
                        </div>
                        <input
                          type="range"
                          min={-240}
                          max={240}
                          step={4}
                          value={draft.portraitOffsetX}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, portraitOffsetX: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Up / Down (Y)</span>
                          <span className="font-mono text-[var(--fg)]">{draft.portraitOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min={-140}
                          max={240}
                          step={4}
                          value={draft.portraitOffsetY}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, portraitOffsetY: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                    </div>
                  </div>

                  {/* 02 · Name Card Pill */}
                  <div className="diu-card p-3 space-y-2.5">
                    <div className="text-[11px] font-bold text-[var(--fg)] flex items-center gap-1.5">
                      <span className="inline-flex h-4 px-1.5 items-center justify-center rounded bg-[var(--sub)] border border-[var(--bd)] font-mono text-[9.5px] text-[var(--mut)]">
                        02
                      </span>
                      Name Card &amp; Dept Badge
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 text-[11px] text-[var(--mut)]">
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Closer / X</span>
                          <span className="font-mono text-[var(--fg)]">{draft.nameOffsetX}px</span>
                        </div>
                        <input
                          type="range"
                          min={-260}
                          max={80}
                          step={4}
                          value={draft.nameOffsetX}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, nameOffsetX: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Up / Down</span>
                          <span className="font-mono text-[var(--fg)]">{draft.nameOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min={-160}
                          max={320}
                          step={4}
                          value={draft.nameOffsetY}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, nameOffsetY: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Size</span>
                          <span className="font-mono text-[var(--fg)]">{draft.nameScale.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.75}
                          max={1.25}
                          step={0.02}
                          value={draft.nameScale}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, nameScale: parseFloat(e.target.value) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                    </div>
                  </div>

                  {/* 03 · Floating App Logo Tile & SYNC Watermark */}
                  <div className="diu-card p-3 space-y-2.5">
                    <div className="text-[11px] font-bold text-[var(--fg)] flex items-center gap-1.5">
                      <span className="inline-flex h-4 px-1.5 items-center justify-center rounded bg-[var(--sub)] border border-[var(--bd)] font-mono text-[9.5px] text-[var(--mut)]">
                        03
                      </span>
                      App Tile &amp; Background Wordmark
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 text-[11px] text-[var(--mut)]">
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Tile X</span>
                          <span className="font-mono text-[var(--fg)]">{draft.logoTileOffsetX}px</span>
                        </div>
                        <input
                          type="range"
                          min={-90}
                          max={240}
                          step={4}
                          value={draft.logoTileOffsetX}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, logoTileOffsetX: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Tile Y</span>
                          <span className="font-mono text-[var(--fg)]">{draft.logoTileOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={240}
                          step={4}
                          value={draft.logoTileOffsetY}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, logoTileOffsetY: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Tile Size</span>
                          <span className="font-mono text-[var(--fg)]">{draft.logoTileScale.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.65}
                          max={1.4}
                          step={0.05}
                          value={draft.logoTileScale}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, logoTileScale: parseFloat(e.target.value) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>SYNC X</span>
                          <span className="font-mono text-[var(--fg)]">{draft.watermarkOffsetX}px</span>
                        </div>
                        <input
                          type="range"
                          min={-200}
                          max={200}
                          step={4}
                          value={draft.watermarkOffsetX}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, watermarkOffsetX: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>SYNC Y</span>
                          <span className="font-mono text-[var(--fg)]">{draft.watermarkOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min={-140}
                          max={220}
                          step={4}
                          value={draft.watermarkOffsetY}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, watermarkOffsetY: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>SYNC Size</span>
                          <span className="font-mono text-[var(--fg)]">{draft.watermarkScale.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.7}
                          max={1.3}
                          step={0.02}
                          value={draft.watermarkScale}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, watermarkScale: parseFloat(e.target.value) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                    </div>
                  </div>

                  {/* 04 · Role Headline & Orbs */}
                  <div className="diu-card p-3 space-y-2.5">
                    <div className="text-[11px] font-bold text-[var(--fg)] flex items-center gap-1.5">
                      <span className="inline-flex h-4 px-1.5 items-center justify-center rounded bg-[var(--sub)] border border-[var(--bd)] font-mono text-[9.5px] text-[var(--mut)]">
                        04
                      </span>
                      Role Headline &amp; 3D Orbs
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[11px] text-[var(--mut)]">
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Role Up / Down (Y)</span>
                          <span className="font-mono text-[var(--fg)]">{draft.roleOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min={-140}
                          max={90}
                          step={4}
                          value={draft.roleOffsetY}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, roleOffsetY: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Role Size</span>
                          <span className="font-mono text-[var(--fg)]">{draft.roleScale.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.75}
                          max={1.2}
                          step={0.02}
                          value={draft.roleScale}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, roleScale: parseFloat(e.target.value) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Orbs Y</span>
                          <span className="font-mono text-[var(--fg)]">{draft.orbsOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min={-260}
                          max={160}
                          step={4}
                          value={draft.orbsOffsetY}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, orbsOffsetY: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Orbs Inward / Spread</span>
                          <span className="font-mono text-[var(--fg)]">{draft.orbsSpreadX}px</span>
                        </div>
                        <input
                          type="range"
                          min={-30}
                          max={140}
                          step={4}
                          value={draft.orbsSpreadX}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, orbsSpreadX: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                    </div>
                  </div>

                  {/* 05 · Corner Sculpted Rings (Width & Size) */}
                  <div className="diu-card p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="text-[11px] font-bold text-[var(--fg)] flex items-center gap-1.5">
                        <span className="inline-flex h-4 px-1.5 items-center justify-center rounded bg-[var(--sub)] border border-[var(--bd)] font-mono text-[9.5px] text-[var(--mut)]">
                          05
                        </span>
                        Corner Rings (Width &amp; Size)
                      </div>
                      <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-[var(--fg)]">
                        <input
                          type="checkbox"
                          checked={draft.showRings !== false}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, showRings: e.target.checked }))
                          }
                          className="h-3.5 w-3.5 rounded border-[var(--bd)]"
                        />
                        Show Rings
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[11px] text-[var(--mut)]">
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Ring Width</span>
                          <span className="font-mono text-[var(--fg)]">{draft.ringStrokeWidth ?? 16}px</span>
                        </div>
                        <input
                          type="range"
                          min={6}
                          max={48}
                          step={1}
                          value={draft.ringStrokeWidth ?? 16}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, ringStrokeWidth: parseInt(e.target.value, 10) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between">
                          <span>Ring Size</span>
                          <span className="font-mono text-[var(--fg)]">{(draft.ringScale ?? 1).toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.55}
                          max={1.45}
                          step={0.05}
                          value={draft.ringScale ?? 1}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, ringScale: parseFloat(e.target.value) }))
                          }
                          className="w-full accent-[var(--fg)]"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Live 1:1 Poster Studio Stage (Interactive Drag + Export) */}
            <div className="lg:col-span-6 flex flex-col items-center gap-3 sticky top-0 rounded-2xl border border-[var(--bd)] bg-[var(--sub)]/55 p-3.5 shadow-inner">
              {/* Interactive Drag Target Selector */}
              <div className="w-full max-w-[490px] flex flex-wrap items-center gap-1.5 justify-between bg-[var(--card)] border border-[var(--bd)] rounded-xl px-2.5 py-1.5 shadow-xs">
                <span className="text-[10.5px] font-semibold text-[var(--mut)] flex items-center gap-1">
                  <Move className="h-3 w-3" /> Drag on card:
                </span>
                <div className="flex flex-wrap gap-1">
                  {DRAG_LAYERS.map((layer) => {
                    const active = dragLayerMode === layer.id;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        onClick={() => setDragLayerMode(layer.id)}
                        style={
                          active
                            ? { backgroundColor: "var(--fg)", color: "var(--bg)" }
                            : undefined
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-colors ${
                          active
                            ? "shadow-xs"
                            : "text-[var(--mut)] hover:text-[var(--fg)] hover:bg-[var(--sub)]"
                        }`}
                      >
                        {layer.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="w-full max-w-[490px] aspect-square rounded-2xl overflow-hidden border border-white/15 bg-zinc-950 shadow-2xl ring-1 ring-black/40 relative select-none">
                <canvas
                  ref={canvasRef}
                  width={1440}
                  height={1440}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
                />
                {activeDragLayer && (
                  <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-black/75 border border-white/15 px-3 py-1 text-[10.5px] font-semibold text-white backdrop-blur-xs">
                    Moving: {activeDragLayer}
                  </div>
                )}
                {(loadingPortrait || removingBg || upscaling) && (
                  <div className="absolute inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center text-xs text-white gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {upscaling
                      ? "Upscaling portrait 2x HD..."
                      : removingBg
                        ? bgStatus || "Auto AI background removal..."
                        : "Loading portrait..."}
                  </div>
                )}
              </div>

              <div className="w-full max-w-[490px] flex flex-wrap items-center justify-between gap-2 bg-[var(--sub)] border border-[var(--bd)] rounded-xl px-2.5 py-1.5">
                <div className="flex items-center gap-1">
                  <span className="text-[10.5px] font-semibold text-[var(--mut)] mr-1">
                    Nudge ({dragLayerMode === "auto" ? "Name Pill" : dragLayerMode}):
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNudgeLayer(-6, 0)}
                    className="h-6 w-6 inline-flex items-center justify-center rounded-md border border-[var(--bd)] bg-[var(--card)] text-[var(--fg)] hover:border-[var(--fg)]"
                    title="Move Left 6px"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNudgeLayer(0, -6)}
                    className="h-6 w-6 inline-flex items-center justify-center rounded-md border border-[var(--bd)] bg-[var(--card)] text-[var(--fg)] hover:border-[var(--fg)]"
                    title="Move Up 6px"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNudgeLayer(0, 6)}
                    className="h-6 w-6 inline-flex items-center justify-center rounded-md border border-[var(--bd)] bg-[var(--card)] text-[var(--fg)] hover:border-[var(--fg)]"
                    title="Move Down 6px"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNudgeLayer(6, 0)}
                    className="h-6 w-6 inline-flex items-center justify-center rounded-md border border-[var(--bd)] bg-[var(--card)] text-[var(--fg)] hover:border-[var(--fg)]"
                    title="Move Right 6px"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {([1440, 2160] as const).map((sz) => {
                    const active = exportSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setExportSize(sz)}
                        style={
                          active
                            ? { backgroundColor: "var(--fg)", color: "var(--bg)" }
                            : undefined
                        }
                        className={`px-2.5 py-1 rounded-md text-[10.5px] font-mono font-semibold transition-colors ${
                          active
                            ? "shadow-xs"
                            : "text-[var(--mut)] hover:text-[var(--fg)] hover:bg-[var(--card)]"
                        }`}
                      >
                        {sz === 2160 ? "2K HD" : "1440p"}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="w-full max-w-[490px] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-mono text-[var(--fg)] font-semibold">
                    {exportSize}×{exportSize} px · 1:1 Studio PNG
                  </span>
                  <span className="text-[10px] font-mono text-[var(--mut)]">
                    Zoom {draft.portraitZoom.toFixed(2)}x · Name ({draft.nameOffsetX},{draft.nameOffsetY}) · Rings {draft.ringStrokeWidth ?? 16}px
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={handleCopyPng} className="diu-bt sm">
                    <Copy className="h-3.5 w-3.5" /> Copy Image
                  </button>
                  <button
                    type="button"
                    disabled={downloading || removingBg}
                    onClick={handleDownloadPng}
                    className="diu-bt p sm"
                  >
                    {downloading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>Download {exportSize === 2160 ? "2K HD" : "1:1"} PNG</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
