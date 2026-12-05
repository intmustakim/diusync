"use client";

import React, { useId } from "react";
import type { PosterConfig } from "@/lib/contributor-poster";

interface ContributorPosterCanvasProps {
  config: PosterConfig;
  portraitSrc: string;
  posterBaseSrc?: string;
  appTileSrc?: string;
  heartLeftSrc?: string;
  heartRightSrc?: string;
}

/**
 * Exact 764x1024 1:1 React replica composited on the authentic master artwork
 * plate with dynamic contributor portrait, Squada One & Six Caps display typography,
 * 3D heart orbs, glossy DIUSync tile, and editable action/footer texts.
 */
export const ContributorPosterCanvas = React.forwardRef<
  HTMLDivElement,
  ContributorPosterCanvasProps
>(function ContributorPosterCanvas(
  {
    config,
    portraitSrc,
    posterBaseSrc = "/poster-assets/poster-base.jpg",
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
      {/* Authentic Master Poster Backdrop Plate */}
      <img
        src={posterBaseSrc}
        alt=""
        style={{
          position: "absolute",
          inset: 0,
          width: 764,
          height: 1024,
          zIndex: 1,
          objectFit: "cover",
          pointerEvents: "none",
        }}
      />

      {/* Tall Condensed Six Caps Background Watermark */}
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
            <stop offset="0%" stopColor="#dfd2bd" stopOpacity="0.9" />
            <stop offset="56%" stopColor="#cdc0aa" stopOpacity="0.7" />
            <stop offset="88%" stopColor="#9e927f" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0d0d0e" stopOpacity="0.02" />
          </linearGradient>
          <pattern
            id={idSyncDots}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <circle cx="2" cy="2" r="1.2" fill="#181715" opacity="0.34" />
          </pattern>
        </defs>
        <g transform="translate(382, 646) scale(1.20, 1.24)">
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fontFamily="'Six Caps', Impact, sans-serif"
            fontSize="425"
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
            fontSize="425"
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
          left: 42,
          zIndex: 6,
          color: "#dfd2be",
          fontFamily: "'Montserrat', sans-serif",
          fontSize: 13.5,
          fontWeight: 500,
          lineHeight: 1.32,
          letterSpacing: "0.04em",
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
          fontWeight: 500,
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
          top: 154,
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
              background:
                "linear-gradient(180deg, rgba(22, 22, 24, 0.96) 0%, rgba(14, 14, 15, 0.98) 100%)",
              boxShadow: "0 10px 24px rgba(0, 0, 0, 0.72)",
              borderRadius: 7,
              color: "#dfd0ba",
              fontFamily: "'Squada One', Impact, sans-serif",
              fontWeight: 400,
              fontSize: 42,
              padding: "4px 18px 5px 22px",
              textTransform: "uppercase",
              letterSpacing: "0.025em",
              lineHeight: 0.92,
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
              background:
                "linear-gradient(180deg, rgba(22, 22, 24, 0.96) 0%, rgba(14, 14, 15, 0.98) 100%)",
              boxShadow: "0 10px 24px rgba(0, 0, 0, 0.72)",
              borderRadius: 7,
              color: "#dfd0ba",
              fontFamily: "'Squada One', Impact, sans-serif",
              fontWeight: 400,
              fontSize: 41,
              padding: "4px 18px 5px 24px",
              marginRight: 2,
              textTransform: "uppercase",
              letterSpacing: "0.025em",
              lineHeight: 0.92,
              textShadow: "0 2px 6px rgba(0, 0, 0, 0.65)",
              display: "inline-block",
            }}
          >
            {config.nameBot}
          </div>
        ) : null}
      </div>

      {/* Contributor Portrait Cutout */}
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
            fontFamily: "'Squada One', Impact, sans-serif",
            fontSize: 96,
          }}
        >
          {initials}
        </div>
      )}

      {/* Subtle Waist Fade Above Role Title */}
      <div
        style={{
          position: "absolute",
          left: 215,
          right: 215,
          top: 615,
          height: 95,
          zIndex: 11,
          background:
            "linear-gradient(180deg, rgba(13, 13, 14, 0) 0%, rgba(13, 13, 14, 0.72) 55%, rgba(13, 13, 14, 0.98) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Authentic 3D App Tile & Floating 3D Hearts */}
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
          top: 656,
          zIndex: 15,
          textAlign: "center",
          pointerEvents: "none",
          padding: "0 24px",
        }}
      >
        <div
          style={{
            fontFamily: "'Squada One', Impact, sans-serif",
            fontWeight: 400,
            fontSize: 84,
            lineHeight: 0.9,
            letterSpacing: "0.015em",
            textTransform: "uppercase",
            background:
              "linear-gradient(180deg, #fff5e2 0%, #ebdcc1 58%, #cbb89a 100%)",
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
            fontFamily: "'Squada One', Impact, sans-serif",
            fontWeight: 400,
            fontSize: 54,
            lineHeight: 0.92,
            letterSpacing: "0.025em",
            textTransform: "uppercase",
            background:
              "linear-gradient(180deg, #fcf0da 0%, #e4d3b6 60%, #c6b194 100%)",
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

      {/* Left & Right Action Texts inside Master Pill Frame */}
      <div
        style={{
          position: "absolute",
          left: 102,
          top: 870,
          width: 175,
          zIndex: 17,
          color: "#dfd2be",
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.055em",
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
            lineHeight: 1.25,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {config.websiteValue}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          right: 102,
          top: 870,
          width: 175,
          zIndex: 17,
          textAlign: "right",
          color: "#dfd2be",
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.055em",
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
            lineHeight: 1.25,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {config.ctaValue}
        </div>
      </div>

      {/* Footer Left & Right Labels */}
      <span
        style={{
          position: "absolute",
          left: 42,
          bottom: 17,
          zIndex: 21,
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
      <span
        style={{
          position: "absolute",
          right: 42,
          bottom: 17,
          zIndex: 21,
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
  );
});
