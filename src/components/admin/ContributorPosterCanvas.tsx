"use client";

import React, { useId } from "react";
import type { PosterConfig } from "@/lib/contributor-poster";

interface ContributorPosterCanvasProps {
  config: PosterConfig;
  portraitSrc: string;
  diusyncLogoSrc?: string;
  diuCrestSrc?: string;
}

/**
 * Exact 764x1024 1:1 React replica of the DIUSync Contributor Poster template.
 * Uses unique per-instance SVG IDs so preview and offscreen HD export instances never collide.
 */
export const ContributorPosterCanvas = React.forwardRef<
  HTMLDivElement,
  ContributorPosterCanvasProps
>(function ContributorPosterCanvas(
  {
    config,
    portraitSrc,
    diusyncLogoSrc = "/icon-192x192.png",
    diuCrestSrc = "/diu_crest_color.png",
  },
  ref
) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  const initials =
    `${config.nameTop.trim().slice(0, 1)}${config.nameBot.trim().slice(0, 1)}`.toUpperCase() ||
    "DS";

  const idHalftone = `ht_${uid}`;
  const idSoftDots = `sd_${uid}`;
  const idCreamGrad = `cg_${uid}`;
  const idFadeLeft = `fl_${uid}`;
  const idFadeRight = `fr_${uid}`;
  const idMaskLeft = `ml_${uid}`;
  const idMaskRight = `mr_${uid}`;
  const idTopGlow = `tg_${uid}`;
  const idNoise = `fn_${uid}`;
  const idSyncGrad = `sg_${uid}`;
  const idSyncDots = `sy_${uid}`;
  const idPuckL = `pl_${uid}`;
  const idRimL = `rl_${uid}`;
  const idHeartL = `hl_${uid}`;
  const idPuckR = `pr_${uid}`;
  const idRimR = `rr_${uid}`;
  const idHeartR = `hr_${uid}`;

  return (
    <div
      ref={ref}
      style={{
        position: "relative",
        width: 764,
        height: 1024,
        overflow: "hidden",
        background: "#0d0d0e",
        fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif",
        WebkitFontSmoothing: "antialiased",
        userSelect: "none",
        flex: "none",
      }}
    >
      {/* Background Satin Drapes & Lighting */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background:
            "radial-gradient(ellipse 66% 52% at 50% 42%, rgba(52, 52, 56, 0.36) 0%, rgba(13, 13, 15, 0.92) 72%, #080809 100%), linear-gradient(128deg, #1b1b1e 0%, #0a0a0b 26%, #18181b 50%, #09090a 74%, #151517 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: "-12%",
          zIndex: 1,
          opacity: 0.72,
          background:
            "conic-gradient(from 165deg at 50% 18%, transparent 0deg, rgba(255,255,255,0.03) 22deg, transparent 48deg, rgba(255,255,255,0.025) 75deg, transparent 110deg), radial-gradient(circle at 18% 22%, rgba(255, 255, 255, 0.055) 0%, transparent 42%), radial-gradient(circle at 84% 26%, rgba(255, 255, 255, 0.045) 0%, transparent 40%), radial-gradient(ellipse 88% 32% at 14% 46%, rgba(255, 255, 255, 0.035) 0%, transparent 58%), radial-gradient(ellipse 85% 32% at 88% 48%, rgba(255, 255, 255, 0.04) 0%, transparent 58%)",
          pointerEvents: "none",
        }}
      />

      {/* Decorative Halftone & Cream Arcs */}
      <svg
        viewBox="0 0 764 1024"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "absolute",
          inset: 0,
          width: 764,
          height: 1024,
          zIndex: 2,
          pointerEvents: "none",
        }}
      >
        <defs>
          <pattern id={idHalftone} width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="#d8c8b4" opacity="0.58" />
          </pattern>
          <pattern id={idSoftDots} width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.2" fill="#e5d7c4" opacity="0.4" />
          </pattern>
          <linearGradient id={idCreamGrad} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e3d5c3" />
            <stop offset="50%" stopColor="#cfc0ad" />
            <stop offset="100%" stopColor="#bcae9b" />
          </linearGradient>
          <linearGradient id={idFadeLeft} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.72" />
            <stop offset="65%" stopColor="#fff" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={idFadeRight} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="65%" stopColor="#fff" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={idMaskLeft}>
            <rect width="764" height="1024" fill={`url(#${idFadeLeft})`} />
          </mask>
          <mask id={idMaskRight}>
            <rect width="764" height="1024" fill={`url(#${idFadeRight})`} />
          </mask>
          <radialGradient id={idTopGlow} cx="50%" cy="0%" r="45%">
            <stop offset="0%" stopColor="#f2e6d4" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#f2e6d4" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="382" cy="18" rx="220" ry="150" fill={`url(#${idTopGlow})`} />
        <circle cx="382" cy="-24" r="262" fill="none" stroke="rgba(225,213,195,0.06)" strokeWidth="2" />
        <circle cx="382" cy="-24" r="326" fill="none" stroke="rgba(225,213,195,0.04)" strokeWidth="1.5" />
        <circle cx="382" cy="-24" r="204" fill="none" stroke={`url(#${idCreamGrad})`} strokeWidth="19" opacity="0.88" />
        <circle cx="382" cy="-24" r="204" fill="none" stroke={`url(#${idSoftDots})`} strokeWidth="19" opacity="0.55" />

        <path d="M -30 785 Q 160 835 280 995" fill="none" stroke={`url(#${idHalftone})`} strokeWidth="64" mask={`url(#${idMaskLeft})`} />
        <path d="M 794 768 Q 610 826 485 995" fill="none" stroke={`url(#${idHalftone})`} strokeWidth="66" mask={`url(#${idMaskRight})`} />

        <path d="M -25 816 Q 134 854 246 984" fill="none" stroke={`url(#${idCreamGrad})`} strokeWidth="20" strokeLinecap="round" opacity="0.92" />
        <path d="M 789 796 Q 630 844 516 984" fill="none" stroke={`url(#${idCreamGrad})`} strokeWidth="20" strokeLinecap="round" opacity="0.92" />
      </svg>

      {/* Subtle Film Grain */}
      <svg
        viewBox="0 0 764 1024"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 3,
          opacity: 0.045,
          pointerEvents: "none",
        }}
      >
        <filter id={idNoise}>
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="764" height="1024" filter={`url(#${idNoise})`} />
      </svg>

      {/* Giant Condensed SYNC Watermark */}
      <svg
        viewBox="0 0 764 1024"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 4,
          pointerEvents: "none",
        }}
      >
        <defs>
          <linearGradient id={idSyncGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e0d3bf" stopOpacity="0.82" />
            <stop offset="55%" stopColor="#cfc2ac" stopOpacity="0.64" />
            <stop offset="88%" stopColor="#9e927f" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0d0d0e" stopOpacity="0.02" />
          </linearGradient>
          <pattern id={idSyncDots} width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.25" fill="#181715" opacity="0.28" />
          </pattern>
        </defs>
        <g transform="translate(382, 610) scale(1.03, 1.92)">
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fontFamily="'Bebas Neue', Impact, sans-serif"
            fontSize="310"
            fontWeight="700"
            letterSpacing="14"
            fill={`url(#${idSyncGrad})`}
          >
            {config.watermarkText || "SYNC"}
          </text>
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fontFamily="'Bebas Neue', Impact, sans-serif"
            fontSize="310"
            fontWeight="700"
            letterSpacing="14"
            fill={`url(#${idSyncDots})`}
            opacity="0.3"
          >
            {config.watermarkText || "SYNC"}
          </text>
        </g>
      </svg>

      {/* Top Corner Labels */}
      <div
        style={{
          position: "absolute",
          top: 29,
          left: 44,
          zIndex: 6,
          color: "#dfd2be",
          fontFamily: "'Montserrat', sans-serif",
          fontSize: 13.5,
          fontWeight: 500,
          lineHeight: 1.32,
          letterSpacing: "0.05em",
          textTransform: "uppercase",
          opacity: 0.92,
        }}
      >
        {config.topLeftLine1}
        <br />
        {config.topLeftLine2}
      </div>

      <div
        style={{
          position: "absolute",
          top: 32,
          right: 44,
          zIndex: 6,
          color: "#dfd2be",
          fontFamily: "'Montserrat', sans-serif",
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          opacity: 0.92,
        }}
      >
        {config.topRight}
      </div>

      {/* Right Stacked Name Pills */}
      <div
        style={{
          position: "absolute",
          top: 158,
          right: 56,
          zIndex: 8,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 4,
        }}
      >
        {config.nameTop.trim() ? (
          <div
            style={{
              background: "linear-gradient(180deg, rgba(31, 31, 33, 0.96) 0%, rgba(15, 15, 17, 0.98) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              boxShadow: "0 12px 26px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.07)",
              borderRadius: 8,
              color: "#e6d7bd",
              fontFamily: "'Grenze', Georgia, serif",
              fontWeight: 900,
              fontSize: 36,
              padding: "5px 16px 7px 20px",
              textTransform: "uppercase",
              letterSpacing: "0.02em",
              lineHeight: 0.96,
              textShadow: "0 2px 6px rgba(0, 0, 0, 0.65)",
              display: "inline-block",
              transformOrigin: "right center",
              transform: "scaleY(1.08)",
            }}
          >
            {config.nameTop}
          </div>
        ) : null}
        {config.nameBot.trim() ? (
          <div
            style={{
              background: "linear-gradient(180deg, rgba(31, 31, 33, 0.96) 0%, rgba(15, 15, 17, 0.98) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              boxShadow: "0 12px 26px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.07)",
              borderRadius: 8,
              color: "#e6d7bd",
              fontFamily: "'Grenze', Georgia, serif",
              fontWeight: 900,
              fontSize: 35,
              padding: "5px 18px 7px 22px",
              marginRight: 2,
              textTransform: "uppercase",
              letterSpacing: "0.02em",
              lineHeight: 0.96,
              textShadow: "0 2px 6px rgba(0, 0, 0, 0.65)",
              display: "inline-block",
              transformOrigin: "right center",
              transform: "scaleY(1.08)",
            }}
          >
            {config.nameBot}
          </div>
        ) : null}
      </div>

      {/* Subject Portrait Aura & Cutout */}
      <div
        style={{
          position: "absolute",
          left: 170,
          top: 50,
          width: 430,
          height: 580,
          zIndex: 9,
          background: "radial-gradient(ellipse 55% 60% at 50% 45%, rgba(255, 240, 220, 0.075) 0%, transparent 72%)",
          pointerEvents: "none",
        }}
      />

      {portraitSrc ? (
        <img
          src={portraitSrc}
          alt={[config.nameTop, config.nameBot].filter(Boolean).join(" ")}
          style={{
            position: "absolute",
            left: 172,
            top: 45,
            width: 420,
            height: 615,
            zIndex: 10,
            objectFit: "contain",
            objectPosition: "bottom center",
            pointerEvents: "none",
            filter: "drop-shadow(0 10px 24px rgba(0, 0, 0, 0.65))",
            transformOrigin: "bottom center",
            transform: `translate(${config.portraitOffsetX}px, ${config.portraitOffsetY}px) scale(${config.portraitScale})`,
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            left: 252,
            top: 170,
            width: 260,
            height: 260,
            borderRadius: "50%",
            zIndex: 10,
            display: "grid",
            placeItems: "center",
            background: "radial-gradient(circle at 35% 30%, #2b2b2f 0%, #141416 100%)",
            border: "2px solid rgba(223, 210, 190, 0.25)",
            color: "#dfd2be",
            fontFamily: "'Grenze', Georgia, serif",
            fontSize: 96,
            fontWeight: 900,
          }}
        >
          {initials}
        </div>
      )}

      {/* Lower Waist Vignette Fade */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 560,
          height: 265,
          zIndex: 11,
          background:
            "linear-gradient(180deg, rgba(13, 13, 15, 0) 0%, rgba(13, 13, 15, 0.65) 38%, rgba(13, 13, 15, 0.97) 78%, rgba(13, 13, 15, 1) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Left Floating App Tile */}
      <div
        style={{
          position: "absolute",
          left: 68,
          top: 198,
          width: 111,
          height: 111,
          zIndex: 13,
          borderRadius: 22,
          background: "linear-gradient(145deg, #272729 0%, #121214 55%, #0c0c0d 100%)",
          border: "1.4px solid rgba(255, 255, 255, 0.16)",
          boxShadow:
            "0 20px 38px rgba(0, 0, 0, 0.85), inset 0 1px 1px rgba(255, 255, 255, 0.25), inset 0 -2px 6px rgba(0, 0, 0, 0.65)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img
          src={diusyncLogoSrc}
          alt="DIUSync Icon"
          style={{
            width: 74,
            height: 74,
            objectFit: "contain",
            filter: "drop-shadow(0 4px 12px rgba(0, 155, 255, 0.38))",
          }}
        />
      </div>

      {/* Left 3D Heart Puck */}
      <svg
        viewBox="0 0 120 120"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "absolute",
          left: -32,
          top: 534,
          width: 118,
          height: 118,
          zIndex: 13,
          transform: "rotate(-18deg)",
          filter: "drop-shadow(0 18px 26px rgba(0, 0, 0, 0.85)) blur(0.65px)",
          pointerEvents: "none",
        }}
      >
        <defs>
          <radialGradient id={idPuckL} cx="38%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#606066" />
            <stop offset="38%" stopColor="#222225" />
            <stop offset="82%" stopColor="#0b0b0d" />
            <stop offset="100%" stopColor="#45454a" />
          </radialGradient>
          <linearGradient id={idRimL} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#55555a" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#d4d4d8" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id={idHeartL} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#bcbcc2" />
            <stop offset="55%" stopColor="#87878d" />
            <stop offset="100%" stopColor="#5a5a60" />
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="104" height="104" rx="44" fill={`url(#${idPuckL})`} stroke={`url(#${idRimL})`} strokeWidth="2.5" />
        <path
          d="M60 88 C60 88 28 69 28 48 C28 36 37 28 48 28 C54 28 58 31 60 35 C62 31 66 28 72 28 C83 28 92 36 92 48 C92 69 60 88 60 88 Z"
          fill={`url(#${idHeartL})`}
        />
      </svg>

      {/* Right 3D Heart Puck */}
      <svg
        viewBox="0 0 160 160"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "absolute",
          right: -30,
          top: 472,
          width: 174,
          height: 174,
          zIndex: 13,
          transform: "rotate(18deg)",
          filter: "drop-shadow(0 22px 32px rgba(0, 0, 0, 0.9)) blur(0.7px)",
          pointerEvents: "none",
        }}
      >
        <defs>
          <radialGradient id={idPuckR} cx="35%" cy="26%" r="72%">
            <stop offset="0%" stopColor="#76767d" />
            <stop offset="34%" stopColor="#252529" />
            <stop offset="78%" stopColor="#0a0a0b" />
            <stop offset="100%" stopColor="#56565d" />
          </radialGradient>
          <linearGradient id={idRimR} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="45%" stopColor="#525258" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#e4e4e7" stopOpacity="0.58" />
          </linearGradient>
          <radialGradient id={idHeartR} cx="42%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#ececef" />
            <stop offset="100%" stopColor="#b4b4ba" />
          </radialGradient>
        </defs>
        <rect x="10" y="10" width="140" height="140" rx="58" fill={`url(#${idPuckR})`} stroke={`url(#${idRimR})`} strokeWidth="3" />
        <path
          d="M80 116 C80 116 38 91 38 64 C38 48 50 37 64 37 C72 37 77 41 80 46 C83 41 88 37 96 37 C110 37 122 48 122 64 C122 91 80 116 80 116 Z"
          fill={`url(#${idHeartR})`}
        />
      </svg>

      {/* Main Role Headlines */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 658,
          zIndex: 15,
          textAlign: "center",
          pointerEvents: "none",
          padding: "0 24px",
        }}
      >
        <div
          style={{
            fontFamily: "'Grenze', Georgia, serif",
            fontWeight: 900,
            fontSize: 70,
            lineHeight: 0.9,
            letterSpacing: "0.015em",
            textTransform: "uppercase",
            background: "linear-gradient(180deg, #fff5e3 0%, #ecd9bc 55%, #cbb595 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            filter: "drop-shadow(0 4px 10px rgba(0, 0, 0, 0.95))",
            display: "inline-block",
            transform: "scaleX(0.95)",
          }}
        >
          {config.roleTop}
        </div>
        <div
          style={{
            marginTop: 2,
            fontFamily: "'Grenze', Georgia, serif",
            fontWeight: 900,
            fontSize: 48,
            lineHeight: 0.94,
            letterSpacing: "0.025em",
            textTransform: "uppercase",
            background: "linear-gradient(180deg, #fdf0da 0%, #e5d2b5 60%, #c8b191 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            filter: "drop-shadow(0 4px 10px rgba(0, 0, 0, 0.95))",
          }}
        >
          {config.roleBot}
        </div>
        <div
          style={{
            marginTop: 4,
            fontFamily: "'Montserrat', sans-serif",
            fontWeight: 600,
            fontSize: 20,
            lineHeight: 1.2,
            letterSpacing: "0.015em",
            color: "#dfd0ba",
            textShadow: "0 2px 8px rgba(0, 0, 0, 0.85)",
          }}
        >
          {config.orgLabel}
        </div>
      </div>

      {/* Bottom Action Container */}
      <div
        style={{
          position: "absolute",
          left: 41,
          right: 41,
          top: 853,
          height: 74,
          zIndex: 16,
          borderRadius: 24,
          border: "1.5px solid #bfa994",
          background: "linear-gradient(180deg, rgba(16, 16, 18, 0.94) 0%, rgba(10, 10, 12, 0.97) 100%)",
          boxShadow: "0 12px 30px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 18px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, maxWidth: 225 }}>
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flex: "none" }}>
            <circle cx="19" cy="19" r="15.5" stroke="#ddd0be" strokeWidth="2" />
            <ellipse cx="19" cy="19" rx="7.5" ry="15.5" stroke="#ddd0be" strokeWidth="1.8" />
            <line x1="19" y1="3.5" x2="19" y2="34.5" stroke="#ddd0be" strokeWidth="1.8" />
            <line x1="3.5" y1="19" x2="34.5" y2="19" stroke="#ddd0be" strokeWidth="1.8" />
            <path d="M6 12 H32" stroke="#ddd0be" strokeWidth="1.6" />
            <path d="M6 26 H32" stroke="#ddd0be" strokeWidth="1.6" />
          </svg>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "#d8c8b4",
                lineHeight: 1.25,
              }}
            >
              {config.websiteLabel}
            </div>
            <div
              style={{
                fontSize: 16.5,
                fontWeight: 500,
                color: "#f0e4d2",
                letterSpacing: "-0.01em",
                lineHeight: 1.2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {config.websiteValue}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, textAlign: "right", maxWidth: 225 }}>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "#d8c8b4",
                lineHeight: 1.25,
              }}
            >
              {config.ctaLabel}
            </div>
            <div
              style={{
                fontSize: 16.5,
                fontWeight: 500,
                color: "#f0e4d2",
                letterSpacing: "-0.01em",
                lineHeight: 1.2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {config.ctaValue}
            </div>
          </div>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              background: "#ddd0be",
              display: "grid",
              placeItems: "center",
              flex: "none",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#141416" xmlns="http://www.w3.org/2000/svg">
              <path d="M21.8 4.2L2.6 11.6c-1.3.5-1.3 1.3-.2 1.6l4.9 1.5 11.4-7.2c.5-.3 1-.1.6.2L10 16l-.4 5.1c.6 0 .9-.3 1.2-.6l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.8-.8l3.2-15.1c.3-1.3-.5-1.9-1.3-1.7z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Center Protruding Resources Bank Card */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 805,
          width: 168,
          height: 142,
          transform: "translateX(-50%)",
          zIndex: 18,
          borderRadius: 22,
          border: "1.5px solid #aa9988",
          background: "radial-gradient(circle at 50% 34%, #242427 0%, #141416 65%, #0c0c0e 100%)",
          boxShadow: "0 18px 38px rgba(0, 0, 0, 0.92), inset 0 1px 1px rgba(255, 255, 255, 0.16)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "10px 8px 12px",
          textAlign: "center",
        }}
      >
        <img
          src={diusyncLogoSrc}
          alt="DIUSync Emblem"
          style={{
            width: 46,
            height: 46,
            objectFit: "contain",
            marginBottom: 8,
            filter: "drop-shadow(0 3px 8px rgba(0, 145, 255, 0.4))",
          }}
        />
        <div
          style={{
            fontFamily: "'Montserrat', sans-serif",
            fontSize: 19,
            fontWeight: 800,
            letterSpacing: "0.05em",
            color: "#dfd0be",
            lineHeight: 1.15,
          }}
        >
          {config.centerTitle}
        </div>
        <div
          style={{
            marginTop: 3,
            fontFamily: "'Montserrat', sans-serif",
            fontSize: 10.2,
            fontWeight: 600,
            letterSpacing: "0.08em",
            color: "#cfc0ad",
            textTransform: "uppercase",
          }}
        >
          {config.centerSub}
        </div>
      </div>

      {/* Bottom Cream Footer Bar */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 56,
          zIndex: 20,
          background: "linear-gradient(180deg, #ccb9a6 0%, #c3ae97 100%)",
          boxShadow: "0 -2px 12px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.35)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 42px",
          color: "#191715",
        }}
      >
        <span
          style={{
            fontFamily: "'Montserrat', sans-serif",
            fontSize: 14.5,
            fontWeight: 600,
            letterSpacing: "0.03em",
            textTransform: "uppercase",
            color: "#211e1c",
          }}
        >
          {config.footerLeft}
        </span>

        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 20,
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: "#0d1624",
              border: "1.5px solid rgba(255, 255, 255, 0.28)",
              boxShadow: "0 2px 6px rgba(0, 0, 0, 0.32)",
              display: "grid",
              placeItems: "center",
              overflow: "hidden",
            }}
          >
            <img
              src={diusyncLogoSrc}
              alt="DIUSync"
              style={{ width: 24, height: 24, objectFit: "contain" }}
            />
          </div>
          <img
            src={diuCrestSrc}
            alt="Daffodil International University"
            style={{
              height: 34,
              width: "auto",
              objectFit: "contain",
              filter: "drop-shadow(0 1px 2px rgba(0, 0, 0, 0.25))",
            }}
          />
        </div>

        <span
          style={{
            fontFamily: "'Montserrat', sans-serif",
            fontSize: 14.5,
            fontWeight: 600,
            letterSpacing: "0.03em",
            textTransform: "uppercase",
            color: "#211e1c",
          }}
        >
          {config.footerRight}
        </span>
      </div>
    </div>
  );
});
