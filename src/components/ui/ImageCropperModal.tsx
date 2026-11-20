"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  FlipHorizontal,
  RotateCcw,
  Circle,
  Square,
  Check,
  X,
  Crop as CropIcon,
  Sparkles,
  Loader2,
  Move,
} from "lucide-react";

export interface ImageCropperModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageFile?: File | null;
  imageSrc?: string | null;
  onCropComplete: (croppedFile: File, previewUrl: string) => void | Promise<void>;
  title?: string;
  circularMaskDefault?: boolean;
  outputSize?: number; // default 800 (1:1 square: 800x800)
}

export function ImageCropperModal({
  isOpen,
  onClose,
  imageFile,
  imageSrc,
  onCropComplete,
  title = "Crop & Adjust Image (1:1)",
  circularMaskDefault = false,
  outputSize = 800,
}: ImageCropperModalProps) {
  const [src, setSrc] = useState<string>("");
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<number>(0);
  const [flip, setFlip] = useState<boolean>(false);
  const [isCircleMask, setIsCircleMask] = useState<boolean>(circularMaskDefault);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Dragging state
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState<number>(340);

  // Determine viewport box size based on window width
  useEffect(() => {
    const updateSize = () => {
      if (typeof window === "undefined") return;
      const w = window.innerWidth;
      if (w < 400) {
        setViewportSize(280);
      } else if (w < 640) {
        setViewportSize(320);
      } else {
        setViewportSize(360);
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Load image source from File or prop
  useEffect(() => {
    if (!isOpen) return;

    let objectUrl = "";
    if (imageFile) {
      objectUrl = URL.createObjectURL(imageFile);
      setSrc(objectUrl);
    } else if (imageSrc) {
      setSrc(imageSrc);
    }

    // Reset settings
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setFlip(false);
    setIsCircleMask(circularMaskDefault);

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isOpen, imageFile, imageSrc, circularMaskDefault]);

  // Read natural dimensions
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
  };

  // Base scale calculation so image covers the 1:1 crop box
  const getBaseScale = useCallback(() => {
    if (!naturalSize.width || !naturalSize.height) return 1;
    const isRotatedQuarter = (rotation / 90) % 2 !== 0;
    const w = isRotatedQuarter ? naturalSize.height : naturalSize.width;
    const h = isRotatedQuarter ? naturalSize.width : naturalSize.height;
    return Math.max(viewportSize / w, viewportSize / h);
  }, [naturalSize, rotation, viewportSize]);

  // Pointer event handlers for smooth 60fps pan dragging
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX - pan.x,
      y: e.clientY - pan.y,
    };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    setPan({
      x: Math.round(e.clientX - dragStartRef.current.x),
      y: Math.round(e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = false;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Math.min(3, Math.max(1, +(prev + delta).toFixed(2))));
  };

  // Rotate 90 degrees clockwise
  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  // Flip horizontal
  const handleFlip = () => {
    setFlip((prev) => !prev);
  };

  // Reset to initial centered state
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setFlip(false);
  };

  // Export cropped 1:1 image using offscreen canvas
  const handleApplyCrop = async () => {
    if (!src || !naturalSize.width || !naturalSize.height) return;

    try {
      setIsProcessing(true);

      const img = new Image();
      img.crossOrigin = "anonymous";

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to load source image for cropping"));
        img.src = src;
      });

      const canvas = document.createElement("canvas");
      canvas.width = outputSize;
      canvas.height = outputSize;

      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not get canvas context");

      // Fill with clean background in case of transparencies
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outputSize, outputSize);

      const baseScale = getBaseScale();
      const ratio = outputSize / viewportSize;

      // Coordinate transformation matching viewport CSS exactly:
      // 1. Move to canvas center (1:1 center)
      ctx.translate(outputSize / 2, outputSize / 2);

      // 2. Scale by output ratio
      ctx.scale(ratio, ratio);

      // 3. Apply user screen-space pan translation
      ctx.translate(pan.x, pan.y);

      // 4. Apply rotation around center
      ctx.rotate((rotation * Math.PI) / 180);

      // 5. Apply horizontal flip
      if (flip) {
        ctx.scale(-1, 1);
      }

      // 6. Draw image centered
      const drawW = naturalSize.width * baseScale * zoom;
      const drawH = naturalSize.height * baseScale * zoom;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

      // Convert to Blob and File
      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            setIsProcessing(false);
            return;
          }

          const filename = (imageFile?.name || "cropped_1x1.jpg").replace(
            /\.[^.]+$/,
            ".jpg"
          );
          const croppedFile = new File([blob], filename, {
            type: "image/jpeg",
            lastModified: Date.now(),
          });

          const previewUrl = URL.createObjectURL(blob);
          await onCropComplete(croppedFile, previewUrl);
          setIsProcessing(false);
          onClose();
        },
        "image/jpeg",
        0.92
      );
    } catch (err) {
      console.error("Error cropping image:", err);
      setIsProcessing(false);
    }
  };

  // Keyboard accessibility
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Enter" && !isProcessing) handleApplyCrop();
      if (e.key === "+" || e.key === "=") {
        setZoom((z) => Math.min(3, +(z + 0.1).toFixed(2)));
      }
      if (e.key === "-") {
        setZoom((z) => Math.max(1, +(z - 0.1).toFixed(2)));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isProcessing, handleApplyCrop, onClose]);

  if (!isOpen) return null;

  const baseScale = getBaseScale();
  const currentScale = baseScale * zoom;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-[480px] rounded-2xl bg-[var(--card,#18181b)] border border-[var(--bd,#27272a)] text-[var(--fg,#fafafa)] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--bd,#27272a)] bg-[var(--sub,#121214)]">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <CropIcon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--fg,#fafafa)] tracking-tight">
                {title}
              </h3>
              <p className="text-[11px] text-[var(--mut,#a1a1aa)]">
                Locked 1:1 Square Ratio · Drag to pan · Scroll to zoom
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--mut,#a1a1aa)] hover:text-[var(--fg,#fafafa)] hover:bg-[var(--bd,#27272a)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Viewport Area */}
        <div className="p-5 flex flex-col items-center bg-[#09090b]">
          <div
            ref={viewportRef}
            style={{ width: viewportSize, height: viewportSize }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className="relative select-none overflow-hidden cursor-grab active:cursor-grabbing rounded-xl bg-neutral-900 border border-neutral-800 shadow-inner touch-none"
          >
            {/* The Image */}
            {src && (
              <img
                src={src}
                alt="Crop subject"
                onLoad={handleImageLoad}
                draggable={false}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transformOrigin: "center center",
                  transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${flip ? -1 : 1}, 1) scale(${currentScale})`,
                  maxWidth: "none",
                  maxHeight: "none",
                  pointerEvents: "none",
                  willChange: "transform",
                }}
              />
            )}

            {/* Dark Mask Overlay with 1:1 Cutout */}
            <div
              className={`absolute inset-0 pointer-events-none transition-all duration-200 border-2 border-emerald-400/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.65)] ${
                isCircleMask ? "rounded-full" : "rounded-lg"
              }`}
            />

            {/* Rule of Thirds Grid Guidelines */}
            {showGrid && (
              <div
                className={`absolute inset-0 pointer-events-none transition-opacity duration-200 ${
                  isCircleMask ? "rounded-full overflow-hidden" : ""
                }`}
              >
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/20" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/20" />
                <div className="absolute top-1/3 left-0 right-0 h-px bg-white/20" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-white/20" />
              </div>
            )}

            {/* Drag Hint Badge */}
            <div className="absolute bottom-2.5 left-2.5 pointer-events-none flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm text-[10px] font-medium text-white/80 border border-white/10">
              <Move className="h-3 w-3" /> Drag to position
            </div>
          </div>
        </div>

        {/* Toolbar & Controls */}
        <div className="px-5 py-3 space-y-3.5 bg-[var(--sub,#121214)] border-t border-[var(--bd,#27272a)]">
          {/* Zoom Control Slider */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, +(z - 0.1).toFixed(2)))}
              className="h-8 w-8 rounded-lg flex items-center justify-center bg-[var(--card,#18181b)] border border-[var(--bd,#27272a)] text-[var(--mut,#a1a1aa)] hover:text-[var(--fg,#fafafa)] hover:border-emerald-500/50 transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>

            <div className="flex-1 flex items-center gap-2">
              <input
                type="range"
                min="1"
                max="3"
                step="0.01"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-[var(--bd,#27272a)] rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <span className="w-11 text-right text-[11px] font-mono text-[var(--mut,#a1a1aa)]">
                {Math.round(zoom * 100)}%
              </span>
            </div>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, +(z + 0.1).toFixed(2)))}
              className="h-8 w-8 rounded-lg flex items-center justify-center bg-[var(--card,#18181b)] border border-[var(--bd,#27272a)] text-[var(--mut,#a1a1aa)] hover:text-[var(--fg,#fafafa)] hover:border-emerald-500/50 transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Actions (Rotate, Flip, Mask, Grid, Reset) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--bd,#27272a)]/60">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRotate}
                className="h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-xs bg-[var(--card,#18181b)] border border-[var(--bd,#27272a)] text-[var(--fg,#fafafa)] hover:border-emerald-500/50 transition-colors"
                title="Rotate 90 degrees clockwise"
              >
                <RotateCw className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-[11px]">{rotation}°</span>
              </button>

              <button
                type="button"
                onClick={handleFlip}
                className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-xs border transition-colors ${
                  flip
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                    : "bg-[var(--card,#18181b)] border-[var(--bd,#27272a)] text-[var(--fg,#fafafa)] hover:border-emerald-500/50"
                }`}
                title="Flip horizontally"
              >
                <FlipHorizontal className="h-3.5 w-3.5" />
                <span className="text-[11px]">Flip</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCircleMask((m) => !m)}
                className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-xs border transition-colors ${
                  isCircleMask
                    ? "bg-blue-500/15 border-blue-500/40 text-blue-300"
                    : "bg-[var(--card,#18181b)] border-[var(--bd,#27272a)] text-[var(--fg,#fafafa)] hover:border-blue-500/50"
                }`}
                title={isCircleMask ? "Switch to square mask" : "Switch to circle mask"}
              >
                {isCircleMask ? (
                  <Circle className="h-3.5 w-3.5" />
                ) : (
                  <Square className="h-3.5 w-3.5" />
                )}
                <span className="text-[11px]">{isCircleMask ? "Circle" : "Square"}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className={`h-8 px-2 rounded-lg text-[11px] border transition-colors ${
                  showGrid
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : "bg-[var(--card,#18181b)] border-[var(--bd,#27272a)] text-[var(--mut,#a1a1aa)]"
                }`}
                title="Toggle grid guidelines"
              >
                Grid
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="h-8 px-2 rounded-lg flex items-center gap-1 text-[11px] bg-[var(--card,#18181b)] border border-[var(--bd,#27272a)] text-[var(--mut,#a1a1aa)] hover:text-[var(--fg,#fafafa)] transition-colors"
                title="Reset adjustments"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[var(--bd,#27272a)] bg-[var(--card,#18181b)]">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="h-9 px-4 rounded-xl text-xs font-medium text-[var(--mut,#a1a1aa)] hover:text-[var(--fg,#fafafa)] hover:bg-[var(--sub,#121214)] transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleApplyCrop}
            disabled={isProcessing}
            className="h-9 px-5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Applying 1:1 Crop...</span>
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Apply Crop</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

