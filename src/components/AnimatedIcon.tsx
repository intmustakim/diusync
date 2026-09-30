"use client";

import React, { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import UseAnimations from "react-useanimations";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "lord-icon": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        src?: string;
        trigger?: string;
        colors?: string;
      };
    }
  }
}

interface AnimatedIconProps {
  /** 
   * A Lucide icon to use as a fallback if the lordiconSrc or lottieIcon fails or is absent.
   */
  lucideIcon?: LucideIcon;
  /**
   * The Lordicon JSON CDN URL. 
   */
  lordiconSrc?: string;
  /**
   * An animation object from react-useanimations (Lottie-based)
   */
  lottieAnimation?: any;
  trigger?: "hover" | "click" | "loop" | "in" | "morph";
  colors?: { primary?: string; secondary?: string };
  size?: number;
  className?: string;
  fillColor?: string;
  strokeColor?: string;
}

export function AnimatedIcon({
  lucideIcon: LucideIcon,
  lordiconSrc,
  lottieAnimation,
  trigger = "hover",
  colors,
  size = 24,
  className = "",
  fillColor,
  strokeColor,
}: AnimatedIconProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    if (lordiconSrc) {
      // Initialize lord-icon element once
      import("@lordicon/element").then(({ defineElement }) => {
        import("lottie-web").then((lottie) => {
          try {
            if (!customElements.get("lord-icon")) {
              defineElement(lottie.default.loadAnimation);
            }
          } catch (e) {
            // Ignore registration errors
          }
        });
      });
    }
  }, [lordiconSrc]);

  if (!isClient) {
    // SSR Fallback
    if (LucideIcon) {
      return <LucideIcon size={size} className={className} />;
    }
    return <span style={{ width: size, height: size, display: "inline-block" }} className={className} />;
  }

  // Option 1: Use react-useanimations (Lottie)
  if (lottieAnimation) {
    return (
      <span className={className} style={{ width: size, height: size, display: "inline-flex", justifyContent: "center", alignItems: "center" }}>
        <UseAnimations
          animation={lottieAnimation}
          size={size}
          strokeColor={strokeColor || "currentColor"}
          fillColor={fillColor || "currentColor"}
        />
      </span>
    );
  }

  // Option 2: Use Lordicon
  if (lordiconSrc) {
    const colorStr = colors
      ? `primary:${colors.primary || "#000"},secondary:${colors.secondary || "#000"}`
      : undefined;

    return (
      <lord-icon
        src={lordiconSrc}
        trigger={trigger}
        colors={colorStr}
        style={{ width: size, height: size }}
        class={className}
      />
    );
  }

  // Option 3: Fallback to Lucide icon with a basic CSS transition on hover
  if (LucideIcon) {
    return (
      <LucideIcon
        size={size}
        className={`transition-all duration-300 group-hover:scale-110 active:scale-95 ${className}`}
      />
    );
  }

  return null;
}
