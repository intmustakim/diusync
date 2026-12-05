"use client";

import React, { useId } from "react";
import type { PosterConfig } from "@/lib/contributor-poster";

interface ContributorPosterCanvasProps {
  config: PosterConfig;
  portraitSrc: string;
  diusyncLogoSrc?: string;
  diuCrestSrc?: string;
  appTileSrc?: string;
  heartLeftSrc?: string;
  heartRightSrc?: string;
}

/**
 * Exact 764x1024 1:1 React replica of the DIUSync Contributor Poster template.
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
    appTileSrc = "/poster-assets/app-tile.png",
    heartLeftSrc = "/poster-assets/heart-left.png",
    heartRightSrc = "/poster-assets/heart-right.png",
  },
  ref
) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  const initials =
    `${config.nameTop.trim().slice(0, 1)}${config.nameBot.trim().slice(0, 1)}`.toUpperCase() ||
    "DS";

  const idSilkBlur = `sb_${uid}`;
  const idHalftone = `ht_${uid}`;
  const idSoftDots = `sd_${uid}`;
  const idCreamGrad = `cg_${uid}`;
  const idCornerBL = `cbl_${uid}`;
  const idCornerBR = `cbr_${uid}`;
  const idFlankL = `fll_${uid}`;
  const idFlankR = `flr_${uid}`;
  const idMaskBL = `mbl_${uid}`;
  const idMaskBR = `mbr_${uid}`;
  const idMaskFL = `mfl_${uid}`;
  const idMaskFR = `mfr_${uid}`;
  const idTopGlow = `tg_${uid}`;
  const idNoise = `fn_${uid}`;
  const idSyncGrad = `sg_${uid}`;
  const idSyncDots = `sy_${uid}`;

  return (
    <div
      ref={ref}
      style={{
        position: "relative",
        width: 764,
        height: 1024,
        overflow: "hidden",
        background: "#080809",
        fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif",
        WebkitFontSmoothing: "antialiased",
        userSelect: "none",
        flex: "none",
      }}
    >
      {/* Background Dark Satin Lighting */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background:
            "radial-gradient(ellipse 68% 54% at 50% 42%, rgba(44, 43, 46, 0.42) 0%, rgba(10, 10, 12, 0.94) 72%, #060607 100%), linear-gradient(132deg, #17171a 0%, #080809 28%, #151518 52%, #070708 76%, #131316 100%)",
        }}
      />

      {/* Silk Curtain Folds + Angled Halftone Corners + Lower Sweeping Arcs */}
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
          <filter id={idSilkBlur}>
            <feGaussianBlur stdDeviation="24" />
          </filter>
          <pattern
            id={idHalftone}
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <circle cx="3" cy="3" r="1.45" fill="#d9cbb7" opacity="0.52" />
          </pattern>
          <pattern
            id={idSoftDots}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <circle cx="2" cy="2" r="1.2" fill="#231f1b" opacity="0.28" />
          </pattern>
          <linearGradient id={idCreamGrad} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e3d5c3" />
            <stop offset="50%" stopColor="#cfc0ad" />
            <stop offset="100%" stopColor="#bcae9b" />
          </linearGradient>
          <radialGradient id={idTopGlow} cx="50%" cy="0%" r="48%">
            <stop offset="0%" stopColor="#f2e6d4" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#f2e6d4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={idCornerBL} cx="3%" cy="94%" r="23%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#fff" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={idCornerBR} cx="97%" cy="92%" r="23%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#fff" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={idFlankL} cx="0%" cy="58%" r="22%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={idFlankR} cx="100%" cy="48%" r="22%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id={idMaskBL}><rect width="764" height="1024" fill={`url(#${idCornerBL})`} /></mask>
          <mask id={idMaskBR}><rect width="764" height="1024" fill={`url(#${idCornerBR})`} /></mask>
          <mask id={idMaskFL}><rect width="764" height="1024" fill={`url(#${idFlankL})`} /></mask>
          <mask id={idMaskFR}><rect width="764" height="1024" fill={`url(#${idFlankR})`} /></mask>
        </defs>

        <g filter={`url(#${idSilkBlur})`} opacity="0.56">
          <path d="M -40 160 Q 170 240 310 520 L 180 560 Q 60 320 -60 260 Z" fill="#232225" />
          <path d="M 810 120 Q 600 220 460 510 L 620 560 Q 720 340 830 260 Z" fill="#262528" />
          <path d="M -30 420 Q 120 450 220 710 L 70 760 Q -20 580 -50 510 Z" fill="#1e1d20" />
          <path d="M 800 390 Q 650 430 550 710 L 700 760 Q 790 570 830 490 Z" fill="#222124" />
        </g>

        <rect width="764" height="1024" fill={`url(#${idHalftone})`} mask={`url(#${idMaskFL})`} opacity="0.22" />
        <rect width="764" height="1024" fill={`url(#${idHalftone})`} mask={`url(#${idMaskFR})`} opacity="0.22" />
        <rect width="764" height="1024" fill={`url(#${idHalftone})`} mask={`url(#${idMaskBL})`} opacity="0.34" />
        <rect width="764" height="1024" fill={`url(#${idHalftone})`} mask={`url(#${idMaskBR})`} opacity="0.34" />

        <ellipse cx="382" cy="18" rx="220" ry="150" fill={`url(#${idTopGlow})`} />
        <circle cx="382" cy="-26" r="256" fill="none" stroke="rgba(225,213,195,0.06)" strokeWidth="2" />
        <circle cx="382" cy="-26" r="322" fill="none" stroke="rgba(225,213,195,0.04)" strokeWidth="1.5" />
        <circle cx="382" cy="-26" r="196" fill="none" stroke={`url(#${idCreamGrad})`} strokeWidth="19" opacity="0.92" />
        <circle cx="382" cy="-26" r="196" fill="none" stroke={`url(#${idSoftDots})`} strokeWidth="19" opacity="0.55" />

        <path d="M -12 780 Q 105 852 162 974" fill="none" stroke={`url(#${idCreamGrad})`} strokeWidth="24" strokeLinecap="round" opacity="0.94" />
        <path d="M -12 780 Q 105 852 162 974" fill="none" stroke={`url(#${idSoftDots})`} strokeWidth="24" opacity="0.6" />

        <path d="M 780 788 Q 645 835 542 974" fill="none" stroke={`url(#${idCreamGrad})`} strokeWidth="32" strokeLinecap="round" opacity="0.94" />
        <path d="M 780 788 Q 645 835 542 974" fill="none" stroke={`url(#${idSoftDots})`} strokeWidth="32" opacity="0.6" />
      </svg>

      {/* Subtle Film Grain */}
      <svg
        viewBox="0 0 764 1024"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 3,
          opacity: 0.04,
          pointerEvents: "none",
        }}
      >
        <filter id={idNoise}>
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="764" height="1024" filter={`url(#${idNoise})`} />
      </svg>

      {/* Tall Slim Six Caps Background Watermark */}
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
            <stop offset="0%" stopColor="#dfd2bd" stopOpacity="0.88" />
            <stop offset="56%" stopColor="#cdc0aa" stopOpacity="0.68" />
            <stop offset="88%" stopColor="#9e927f" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#080809" stopOpacity="0.02" />
          </linearGradient>
          <pattern id={idSyncDots} width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="#181715" opacity="0.34" />
          </pattern>
        </defs>
        <g transform="translate(382, 642) scale(1.22, 1.24)">
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fontFamily="'Six Caps', Impact, sans-serif"
            fontSize="420"
            fontWeight="400"
            letterSpacing="10"
            fill={`url(#${idSyncGrad})`}
          >
            {config.watermarkText || "SYNC"}
          </text>
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fontFamily="'Six Caps', Impact, sans-serif"
            fontSize="420"
            fontWeight="400"
            letterSpacing="10"
            fill={`url(#${idSyncDots})`}
            opacity="0.32"
          >
            {config.watermarkText || "SYNC"}
          </text>
        </g>
      </svg>

      {/* Top Corner Labels */}
      <div
        style={{
          position: "absolute",
          top: 28,
          left: 44,
          zIndex: 6,
          color: "#dfd2be",
          fontFamily: "'Montserrat', sans-serif",
          fontSize: 13.5,
          fontWeight: 500,
          lineHeight: 1.32,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          opacity: 0.9,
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
          fontWeight: 500,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          opacity: 0.9,
        }}
      >
        {config.topRight}
      </div>

      {/* Right Stacked Name Pills */}
      <div
        style={{
          position: "absolute",
          top: 156,
          right: 54,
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
              background: "linear-gradient(180deg, rgba(24, 24, 26, 0.95) 0%, rgba(14, 14, 16, 0.97) 100%)",
              boxShadow: "0 12px 28px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
              borderRadius: 7,
              color: "#dfd0ba",
              fontFamily: "'Germania One', Georgia, serif",
              fontWeight: 400,
              fontSize: 38,
              padding: "5px 18px 6px 20px",
              textTransform: "uppercase",
              letterSpacing: "0.025em",
              lineHeight: 0.95,
              textShadow: "0 2px 6px rgba(0, 0, 0, 0.65)",
              display: "inline-block",
            }}
          >
            {config.nameTop}
          </div>
        ) : null}
        {config.nameBot.trim() ? (
          <div
            style={{
              background: "linear-gradient(180deg, rgba(24, 24, 26, 0.95) 0%, rgba(14, 14, 16, 0.97) 100%)",
              boxShadow: "0 12px 28px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
              borderRadius: 7,
              color: "#dfd0ba",
              fontFamily: "'Germania One', Georgia, serif",
              fontWeight: 400,
              fontSize: 37,
              padding: "5px 18px 6px 22px",
              marginRight: 2,
              textTransform: "uppercase",
              letterSpacing: "0.025em",
              lineHeight: 0.95,
              textShadow: "0 2px 6px rgba(0, 0, 0, 0.65)",
              display: "inline-block",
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
          left: 165,
          top: 44,
          width: 435,
          height: 600,
          zIndex: 9,
          background: "radial-gradient(ellipse 55% 60% at 50% 45%, rgba(255, 240, 220, 0.07) 0%, transparent 72%)",
          pointerEvents: "none",
        }}
      />

      {portraitSrc ? (
        <img
          src={portraitSrc}
          alt={[config.nameTop, config.nameBot].filter(Boolean).join(" ")}
          style={{
            position: "absolute",
            left: 142,
            top: 38,
            width: 480,
            height: 660,
            zIndex: 10,
            objectFit: "contain",
            objectPosition: "bottom center",
            pointerEvents: "none",
            filter: "drop-shadow(0 12px 28px rgba(0, 0, 0, 0.68))",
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
            fontFamily: "'Germania One', Georgia, serif",
            fontSize: 96,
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
          top: 620,
          height: 210,
          zIndex: 11,
          background:
            "linear-gradient(180deg, rgba(8, 8, 9, 0) 0%, rgba(8, 8, 9, 0.5) 34%, rgba(8, 8, 9, 0.94) 68%, rgba(8, 8, 9, 1) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Authentic Extracted 3D App Tile & Floating 3D Heart Orbs */}
      <img
        src={appTileSrc}
        alt="DIUSync"
        style={{
          position: "absolute",
          left: 68,
          top: 200,
          width: 112,
          height: 111,
          zIndex: 13,
          borderRadius: 22,
          boxShadow: "0 22px 44px rgba(0, 0, 0, 0.88)",
          pointerEvents: "none",
        }}
      />

      <img
        src={heartLeftSrc}
        alt=""
        style={{
          position: "absolute",
          left: 0,
          top: 455,
          width: 124,
          height: 157,
          zIndex: 13,
          pointerEvents: "none",
        }}
      />

      <img
        src={heartRightSrc}
        alt=""
        style={{
          position: "absolute",
          right: 0,
          top: 414,
          width: 140,
          height: 214,
          zIndex: 13,
          pointerEvents: "none",
        }}
      />

      {/* Main Role Headlines */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 660,
          zIndex: 15,
          textAlign: "center",
          pointerEvents: "none",
          padding: "0 24px",
        }}
      >
        <div
          style={{
            fontFamily: "'Germania One', Georgia, serif",
            fontWeight: 400,
            fontSize: 74,
            lineHeight: 0.92,
            letterSpacing: "0.015em",
            textTransform: "uppercase",
            background: "linear-gradient(180deg, #fff5e2 0%, #ebdcc1 58%, #ccb99c 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            filter: "drop-shadow(0 5px 12px rgba(0, 0, 0, 0.95))",
            display: "inline-block",
          }}
        >
          {config.roleTop}
        </div>
        <div
          style={{
            marginTop: 2,
            fontFamily: "'Germania One', Georgia, serif",
            fontWeight: 400,
            fontSize: 48,
            lineHeight: 0.95,
            letterSpacing: "0.025em",
            textTransform: "uppercase",
            background: "linear-gradient(180deg, #fcf0da 0%, #e4d3b6 60%, #c6b194 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            filter: "drop-shadow(0 5px 12px rgba(0, 0, 0, 0.95))",
          }}
        >
          {config.roleBot}
        </div>
        <div
          style={{
            marginTop: 4,
            fontFamily: "'Montserrat', sans-serif",
            fontWeight: 600,
            fontSize: 20.5,
            lineHeight: 1.2,
            letterSpacing: "0.01em",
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
          borderRadius: 22,
          border: "1.4px solid #b5a592",
          background: "linear-gradient(180deg, #131315 0%, #0b0b0d 100%)",
          boxShadow: "0 12px 30px rgba(0, 0, 0, 0.82), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, maxWidth: 225 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: "#dfd1bd",
              display: "grid",
              placeItems: "center",
              flex: "none",
              boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.45)",
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="9.5" stroke="#161513" strokeWidth="1.9" />
              <ellipse cx="12" cy="12" rx="4.5" ry="9.5" stroke="#161513" strokeWidth="1.6" />
              <line x1="12" y1="2.5" x2="12" y2="21.5" stroke="#161513" strokeWidth="1.6" />
              <line x1="2.5" y1="12" x2="21.5" y2="12" stroke="#161513" strokeWidth="1.6" />
              <path d="M4 7.8 H20" stroke="#161513" strokeWidth="1.4" />
              <path d="M4 16.2 H20" stroke="#161513" strokeWidth="1.4" />
            </svg>
          </div>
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
              borderRadius: 10,
              background: "#dfd1bd",
              display: "grid",
              placeItems: "center",
              flex: "none",
              boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.45)",
            }}
          >
            <svg width="21" height="21" viewBox="0 0 24 24" fill="#161513" xmlns="http://www.w3.org/2000/svg">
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
          top: 818,
          width: 172,
          height: 128,
          transform: "translateX(-50%)",
          zIndex: 18,
          borderRadius: 22,
          border: "1.4px solid #a69785",
          background: "radial-gradient(circle at 50% 34%, #222225 0%, #131315 65%, #0c0c0e 100%)",
          boxShadow: "0 18px 38px rgba(0, 0, 0, 0.94), inset 0 1px 1px rgba(255, 255, 255, 0.16)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "8px 8px 10px",
          textAlign: "center",
        }}
      >
        <img
          src={diusyncLogoSrc}
          alt="DIUSync Emblem"
          style={{
            width: 44,
            height: 44,
            objectFit: "contain",
            marginBottom: 6,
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
            marginTop: 2,
            fontFamily: "'Montserrat', sans-serif",
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: "0.08em",
            color: "#cfc0ad",
            textTransform: "uppercase",
          }}
        >
          {config.centerSub}
        </div>
      </div>

      {/* Bottom Cream Footer Bar with Rounded Top Corners */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 55,
          zIndex: 20,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          background: "linear-gradient(180deg, #ccb8a4 0%, #c1ac95 100%)",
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
            gap: 24,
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
