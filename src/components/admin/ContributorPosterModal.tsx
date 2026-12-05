"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import {
  X,
  Download,
  FileCode2,
  Sparkles,
  Loader2,
  Upload,
  RotateCcw,
  Wand2,
  Image as ImageIcon,
} from "lucide-react";
import type { Contributor } from "@/lib/types";
import {
  type PosterConfig,
  DEFAULT_POSTER_CONFIG,
  contributorToPosterConfig,
  removeContributorBackground,
  fetchImageAsBlob,
  blobToDataUrl,
  urlToDataUrl,
  buildContributorPosterHtml,
} from "@/lib/contributor-poster";
import { ContributorPosterCanvas } from "@/components/admin/ContributorPosterCanvas";

interface ContributorPosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  contributors: Contributor[];
  initialContributor?: Contributor | null;
}

const POSTER_FONTS_LINK_ID = "diusync-poster-studio-fonts-v3";
const POSTER_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Six+Caps&family=Squada+One&display=swap";

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "contributor"
  );
}

export function ContributorPosterModal({
  isOpen,
  onClose,
  contributors,
  initialContributor,
}: ContributorPosterModalProps) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [config, setConfig] = useState<PosterConfig>(DEFAULT_POSTER_CONFIG);

  const [cutoutDataUrl, setCutoutDataUrl] = useState<string>("");
  const [originalDataUrl, setOriginalDataUrl] = useState<string>("");
  const [useCutout, setUseCutout] = useState<boolean>(true);
  const [processingBg, setProcessingBg] = useState<boolean>(false);
  const [bgStatus, setBgStatus] = useState<string>("");
  const [bgProgress, setBgProgress] = useState<number>(0);

  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [exportingHtml, setExportingHtml] = useState<boolean>(false);

  const [logoDataUri, setLogoDataUri] = useState<string>("");
  const [crestDataUri, setCrestDataUri] = useState<string>("");
  const [posterBaseUri, setPosterBaseUri] = useState<string>("");
  const [appTileUri, setAppTileUri] = useState<string>("");
  const [heartLeftUri, setHeartLeftUri] = useState<string>("");
  const [heartRightUri, setHeartRightUri] = useState<string>("");

  const cutoutCacheRef = useRef<Map<string, { cutout: string; original: string }>>(
    new Map()
  );
  const activeRunRef = useRef<number>(0);
  const exportPosterRef = useRef<HTMLDivElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState<number>(0.46);

  // Inject poster Google Fonts dynamically when studio opens
  useEffect(() => {
    if (!isOpen) return;
    const existing = document.getElementById(POSTER_FONTS_LINK_ID) as HTMLLinkElement | null;
    if (!existing) {
      const link = document.createElement("link");
      link.id = POSTER_FONTS_LINK_ID;
      link.rel = "stylesheet";
      link.href = POSTER_FONTS_URL;
      document.head.appendChild(link);
    } else if (existing.href !== POSTER_FONTS_URL) {
      existing.href = POSTER_FONTS_URL;
    }

    // Preload DIUSync, DIU emblem, and 3D sprite data URIs for inline HTML & crisp canvas export
    urlToDataUrl("/icon-192x192.png").then(setLogoDataUri).catch(() => {});
    urlToDataUrl("/diu_crest_color.png").then(setCrestDataUri).catch(() => {});
    urlToDataUrl("/poster-assets/poster-base.jpg").then(setPosterBaseUri).catch(() => {});
    urlToDataUrl("/poster-assets/app-tile.png").then(setAppTileUri).catch(() => {});
    urlToDataUrl("/poster-assets/heart-left.png").then(setHeartLeftUri).catch(() => {});
    urlToDataUrl("/poster-assets/heart-right.png").then(setHeartRightUri).catch(() => {});
  }, [isOpen]);

  // Keep live preview responsive to container size
  useEffect(() => {
    if (!isOpen) return;
    const updateScale = () => {
      const el = previewWrapRef.current;
      if (!el) return;
      const wScale = (el.clientWidth - 24) / 764;
      const hScale = (el.clientHeight - 24) / 1024;
      const next = Math.max(0.24, Math.min(0.58, Math.min(wScale, hScale)));
      if (Number.isFinite(next)) setPreviewScale(next);
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (previewWrapRef.current) ro.observe(previewWrapRef.current);
    window.addEventListener("resize", updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [isOpen]);

  // Select initial contributor when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const target =
      initialContributor ||
      contributors.find((c) => c.isLead) ||
      contributors[0] ||
      null;
    if (target) {
      setSelectedId(target.id);
    } else {
      setConfig(DEFAULT_POSTER_CONFIG);
      setCutoutDataUrl("");
      setOriginalDataUrl("");
    }
  }, [isOpen, initialContributor, contributors]);

  const selectedContributor = useMemo(
    () => contributors.find((c) => c.id === selectedId) || null,
    [contributors, selectedId]
  );

  // Sync contributor fields + auto-run background removal whenever selected contributor changes
  useEffect(() => {
    if (!isOpen || !selectedContributor) return;

    setConfig(contributorToPosterConfig(selectedContributor));
    setUseCutout(true);

    const imgUrl = (selectedContributor.imageUrl || "").trim();
    if (!imgUrl) {
      setCutoutDataUrl("");
      setOriginalDataUrl("");
      setProcessingBg(false);
      setBgStatus("No contributor photo uploaded");
      setBgProgress(0);
      return;
    }

    const cacheKey = `${selectedContributor.id}::${imgUrl}`;
    const cached = cutoutCacheRef.current.get(cacheKey);
    if (cached) {
      setCutoutDataUrl(cached.cutout);
      setOriginalDataUrl(cached.original);
      setProcessingBg(false);
      setBgStatus("Cutout ready (cached)");
      setBgProgress(100);
      return;
    }

    const runId = ++activeRunRef.current;
    setProcessingBg(true);
    setBgProgress(4);
    setBgStatus("Fetching contributor photo...");

    (async () => {
      try {
        const blob = await fetchImageAsBlob(imgUrl);
        const rawUri = await blobToDataUrl(blob);
        if (activeRunRef.current !== runId) return;
        setOriginalDataUrl(rawUri);

        const cutoutUri = await removeContributorBackground(
          rawUri,
          (pct, stage) => {
            if (activeRunRef.current !== runId) return;
            setBgProgress(pct);
            setBgStatus(stage);
          }
        );

        if (activeRunRef.current !== runId) return;
        setCutoutDataUrl(cutoutUri);
        cutoutCacheRef.current.set(cacheKey, {
          cutout: cutoutUri,
          original: rawUri,
        });
        setBgStatus("AI background removed");
      } catch (err) {
        if (activeRunRef.current !== runId) return;
        console.warn("Poster studio cutout error:", err);
        setBgStatus("Cutout failed — using original / upload custom photo");
        setCutoutDataUrl("");
      } finally {
        if (activeRunRef.current === runId) {
          setProcessingBg(false);
        }
      }
    })();
  }, [isOpen, selectedContributor]);

  if (!isOpen) return null;

  const activePortraitSrc =
    useCutout && cutoutDataUrl ? cutoutDataUrl : originalDataUrl;

  const handleRerunCutout = async () => {
    if (!originalDataUrl && !selectedContributor?.imageUrl) {
      toast.error("Please upload a photo or select a contributor with a photo.");
      return;
    }
    const runId = ++activeRunRef.current;
    setProcessingBg(true);
    setUseCutout(true);
    setBgProgress(5);
    setBgStatus("Re-running AI background removal...");

    try {
      const source = originalDataUrl || selectedContributor!.imageUrl!;
      const cutoutUri = await removeContributorBackground(source, (pct, stage) => {
        if (activeRunRef.current !== runId) return;
        setBgProgress(pct);
        setBgStatus(stage);
      });
      if (activeRunRef.current !== runId) return;
      setCutoutDataUrl(cutoutUri);
      if (selectedContributor?.imageUrl) {
        cutoutCacheRef.current.set(
          `${selectedContributor.id}::${selectedContributor.imageUrl.trim()}`,
          { cutout: cutoutUri, original: originalDataUrl || cutoutUri }
        );
      }
      setBgStatus("AI background removed");
      toast.success("Background removed cleanly.");
    } catch {
      toast.error("Failed to remove background for this photo.");
      setBgStatus("Cutout failed — try uploading PNG/JPG");
    } finally {
      if (activeRunRef.current === runId) {
        setProcessingBg(false);
      }
    }
  };

  const handleCustomPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }

    const runId = ++activeRunRef.current;
    setProcessingBg(true);
    setUseCutout(true);
    setBgProgress(6);
    setBgStatus("Processing custom photo...");

    try {
      const rawUri = await blobToDataUrl(file);
      if (activeRunRef.current !== runId) return;
      setOriginalDataUrl(rawUri);

      const cutoutUri = await removeContributorBackground(file, (pct, stage) => {
        if (activeRunRef.current !== runId) return;
        setBgProgress(pct);
        setBgStatus(stage);
      });
      if (activeRunRef.current !== runId) return;
      setCutoutDataUrl(cutoutUri);
      setBgStatus("Custom photo cutout ready");
      toast.success("Custom photo loaded & background removed.");
    } catch {
      toast.error("Could not process custom photo.");
      setBgStatus("Upload cutout failed — using original");
    } finally {
      if (activeRunRef.current === runId) {
        setProcessingBg(false);
      }
    }
  };

  const handleDownloadHtml = async () => {
    setExportingHtml(true);
    try {
      const [
        diusyncLogoUri,
        diuCrestUri,
        resolvedPosterBase,
        resolvedAppTile,
        resolvedHeartLeft,
        resolvedHeartRight,
      ] = await Promise.all([
        logoDataUri || urlToDataUrl("/icon-192x192.png").catch(() => ""),
        crestDataUri || urlToDataUrl("/diu_crest_color.png").catch(() => ""),
        posterBaseUri || urlToDataUrl("/poster-assets/poster-base.jpg").catch(() => ""),
        appTileUri || urlToDataUrl("/poster-assets/app-tile.png").catch(() => ""),
        heartLeftUri || urlToDataUrl("/poster-assets/heart-left.png").catch(() => ""),
        heartRightUri || urlToDataUrl("/poster-assets/heart-right.png").catch(() => ""),
      ]);

      const htmlString = buildContributorPosterHtml(config, {
        portraitDataUrl: activePortraitSrc,
        diusyncLogoUri,
        diuCrestUri,
        posterBaseUri: resolvedPosterBase,
        appTileUri: resolvedAppTile,
        heartLeftUri: resolvedHeartLeft,
        heartRightUri: resolvedHeartRight,
      });

      const blob = new Blob([htmlString], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const fileSlug = slugifyName(
        [config.nameTop, config.nameBot].filter(Boolean).join(" ")
      );
      a.download = `${fileSlug}-diusync-card.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Standalone 1:1 HTML poster downloaded!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to export HTML poster.");
    } finally {
      setExportingHtml(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!exportPosterRef.current) return;
    setExportingPng(true);
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const dataUrl = await toPng(exportPosterRef.current, {
        width: 764,
        height: 1024,
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#0d0d0e",
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      const fileSlug = slugifyName(
        [config.nameTop, config.nameBot].filter(Boolean).join(" ")
      );
      a.download = `${fileSlug}-diusync-card.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success("HD Poster PNG (1528x2048) downloaded!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to render PNG. Try Download HTML as fallback.");
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div
      className="diu-modal-scrim"
      style={{ zIndex: 70 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="diu-modal-box w-full max-w-6xl animate-in fade-in zoom-in-95 duration-150"
        style={{ maxHeight: "94vh", display: "flex", flexDirection: "column" }}
      >
        {/* Header */}
        <div className="diu-modal-header flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--fg)] leading-tight">
                Contributor Poster Studio
              </h3>
              <p className="text-[11px] text-[var(--mut)]">
                Auto-fills the 1:1 DIUSync template from contributor data &amp; removes photo background automatically
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="h-9 max-w-[230px] rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              aria-label="Select Contributor"
            >
              {contributors.length === 0 ? (
                <option value="">Default Template</option>
              ) : (
                contributors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.role})
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={onClose}
              className="diu-bt sm"
              style={{ width: "32px", height: "32px", padding: 0 }}
              title="Close Studio"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="diu-modal-body grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto p-4 sm:p-5">
          {/* Left: Scaled Live Preview */}
          <div
            ref={previewWrapRef}
            className="lg:col-span-6 relative rounded-2xl border border-[var(--bd)] bg-[#080809] flex items-center justify-center overflow-hidden min-h-[420px] lg:min-h-[540px]"
          >
            <div
              style={{
                width: Math.round(764 * previewScale),
                height: Math.round(1024 * previewScale),
                position: "relative",
                boxShadow: "0 20px 60px rgba(0,0,0,0.7)",
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  transform: `scale(${previewScale})`,
                  transformOrigin: "top left",
                  width: 764,
                  height: 1024,
                }}
              >
                <ContributorPosterCanvas
                  config={config}
                  portraitSrc={activePortraitSrc}
                  posterBaseSrc={posterBaseUri || "/poster-assets/poster-base.jpg"}
                  appTileSrc={appTileUri || "/poster-assets/app-tile.png"}
                  heartLeftSrc={heartLeftUri || "/poster-assets/heart-left.png"}
                  heartRightSrc={heartRightUri || "/poster-assets/heart-right.png"}
                />
              </div>
            </div>

            {processingBg && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full border border-white/15 bg-black/85 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                <span>{bgStatus || `Processing (${bgProgress}%)...`}</span>
              </div>
            )}
          </div>

          {/* Right: Controls */}
          <div className="lg:col-span-6 space-y-4 overflow-y-auto pr-1">
            {/* Cutout & Framing Box */}
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--sub)] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wand2 className="h-4 w-4 text-sky-500" />
                  <span className="text-xs font-bold text-[var(--fg)]">
                    Photo &amp; AI Background Removal
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--mut)]">
                  {bgStatus || "Ready"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUseCutout((prev) => !prev)}
                  disabled={!cutoutDataUrl || processingBg}
                  className="diu-bt sm"
                  style={{ height: "32px", fontSize: "11px" }}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  {useCutout && cutoutDataUrl ? "Cutout Active (Switch Original)" : "Use AI Cutout"}
                </button>

                <button
                  type="button"
                  onClick={handleRerunCutout}
                  disabled={processingBg}
                  className="diu-bt sm"
                  style={{ height: "32px", fontSize: "11px" }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  Re-run Remove BG
                </button>

                <label
                  className="diu-bt sm cursor-pointer"
                  style={{ height: "32px", fontSize: "11px" }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Custom Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomPhotoUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      portraitScale: 1,
                      portraitOffsetX: 0,
                      portraitOffsetY: 0,
                    }))
                  }
                  className="diu-bt sm"
                  style={{ height: "32px", fontSize: "11px" }}
                  title="Reset photo zoom and position"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              {/* Framing Sliders */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[var(--mut)]">
                    <span>Zoom</span>
                    <span>{config.portraitScale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.6"
                    max="1.7"
                    step="0.02"
                    value={config.portraitScale}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, portraitScale: Number(e.target.value) }))
                    }
                    className="w-full accent-[var(--pri)]"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[var(--mut)]">
                    <span>Move X</span>
                    <span>{config.portraitOffsetX}px</span>
                  </div>
                  <input
                    type="range"
                    min="-120"
                    max="120"
                    step="2"
                    value={config.portraitOffsetX}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, portraitOffsetX: Number(e.target.value) }))
                    }
                    className="w-full accent-[var(--pri)]"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[var(--mut)]">
                    <span>Move Y</span>
                    <span>{config.portraitOffsetY}px</span>
                  </div>
                  <input
                    type="range"
                    min="-140"
                    max="140"
                    step="2"
                    value={config.portraitOffsetY}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, portraitOffsetY: Number(e.target.value) }))
                    }
                    className="w-full accent-[var(--pri)]"
                  />
                </label>
              </div>
            </div>

            {/* Text Customization Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Name Pill (Top)
                </label>
                <input
                  type="text"
                  value={config.nameTop}
                  onChange={(e) => setConfig({ ...config, nameTop: e.target.value })}
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Name Pill (Bottom)
                </label>
                <input
                  type="text"
                  value={config.nameBot}
                  onChange={(e) => setConfig({ ...config, nameBot: e.target.value })}
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Headline Line 1
                </label>
                <input
                  type="text"
                  value={config.roleTop}
                  onChange={(e) => setConfig({ ...config, roleTop: e.target.value })}
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Headline Line 2
                </label>
                <input
                  type="text"
                  value={config.roleBot}
                  onChange={(e) => setConfig({ ...config, roleBot: e.target.value })}
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Sub-Brand / Affiliation
                </label>
                <input
                  type="text"
                  value={config.orgLabel}
                  onChange={(e) => setConfig({ ...config, orgLabel: e.target.value })}
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Giant Watermark Text
                </label>
                <input
                  type="text"
                  value={config.watermarkText}
                  onChange={(e) =>
                    setConfig({ ...config, watermarkText: e.target.value })
                  }
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Top Left Badge (Line 1)
                </label>
                <input
                  type="text"
                  value={config.topLeftLine1}
                  onChange={(e) =>
                    setConfig({ ...config, topLeftLine1: e.target.value })
                  }
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Top Left Badge (Line 2)
                </label>
                <input
                  type="text"
                  value={config.topLeftLine2}
                  onChange={(e) =>
                    setConfig({ ...config, topLeftLine2: e.target.value })
                  }
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Website Display
                </label>
                <input
                  type="text"
                  value={config.websiteValue}
                  onChange={(e) =>
                    setConfig({ ...config, websiteValue: e.target.value })
                  }
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">
                  Community CTA Text
                </label>
                <input
                  type="text"
                  value={config.ctaValue}
                  onChange={(e) => setConfig({ ...config, ctaValue: e.target.value })}
                  className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Offscreen 1:1 Unscaled Poster for Crisp 2x PNG Export */}
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            left: -10000,
            top: 0,
            width: 764,
            height: 1024,
            pointerEvents: "none",
            opacity: 1,
          }}
        >
          <ContributorPosterCanvas
            ref={exportPosterRef}
            config={config}
            portraitSrc={activePortraitSrc}
            posterBaseSrc={posterBaseUri || "/poster-assets/poster-base.jpg"}
            appTileSrc={appTileUri || "/poster-assets/app-tile.png"}
            heartLeftSrc={heartLeftUri || "/poster-assets/heart-left.png"}
            heartRightSrc={heartRightUri || "/poster-assets/heart-right.png"}
          />
        </div>

        {/* Footer */}
        <div className="diu-modal-footer flex-wrap justify-between gap-2">
          <div className="text-[11px] text-[var(--mut)]">
            Output size: <strong className="text-[var(--fg)]">764 × 1024</strong>{" "}
            (PNG exports at 2x HD <strong className="text-[var(--fg)]">1528 × 2048</strong>)
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button type="button" onClick={onClose} className="diu-bt sm">
              Close
            </button>

            <button
              type="button"
              disabled={exportingHtml}
              onClick={handleDownloadHtml}
              className="diu-bt sm"
            >
              {exportingHtml ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileCode2 className="h-3.5 w-3.5" />
              )}
              <span>{exportingHtml ? "Generating..." : "Download HTML"}</span>
            </button>

            <button
              type="button"
              disabled={exportingPng}
              onClick={handleDownloadPng}
              className="diu-bt p sm"
            >
              {exportingPng ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>{exportingPng ? "Rendering..." : "Download PNG (HD)"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
