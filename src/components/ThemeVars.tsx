"use client";

import { useSiteConfig } from "@/lib/db";
import { useEffect, useState } from "react";

/** Applies the admin-managed theme values from Firebase as CSS variables. */
export function ThemeVars() {
  const { config } = useSiteConfig();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const href = config.branding.faviconUrl;
    if (!href) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = href;
  }, [config.branding.faviconUrl]);

  if (!mounted || !config.theme || !config.theme.light || !config.theme.dark) return null;

  const { light, dark, radius } = config.theme;

  const isLegacy = (v: string) => {
    return !v || !v.trim() || v.includes("oklch");
  };

  const buildVars = (modeObj: Record<string, string>, isDark: boolean) => {
    if (!modeObj) return "";
    const vars: string[] = [];
    Object.entries(modeObj).forEach(([k, v]) => {
      if (v && v.trim() && !isLegacy(v)) {
        vars.push(`--${k}: ${v.trim()};`);
        if (k === "primary") {
          vars.push(`--pri: ${v.trim()};`);
          vars.push(`--on-primary: ${isDark ? "#0e0e0d" : "#ffffff"};`);
          vars.push(`--onpri: ${isDark ? "#0e0e0d" : "#ffffff"};`);
        } else if (k === "background") {
          vars.push(`--bg: ${v.trim()};`);
        } else if (k === "foreground") {
          vars.push(`--fg: ${v.trim()};`);
        }
      }
    });
    return vars.join("\n      ");
  };

  const css = `
    :root {
      ${buildVars(light, false)}
      ${radius && !isLegacy(radius) ? `--radius: ${radius.trim()};` : ""}
    }
    .dark {
      ${buildVars(dark, true)}
    }
  `;

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
