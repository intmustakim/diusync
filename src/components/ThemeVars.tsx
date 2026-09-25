"use client";

import { useSiteConfig } from "@/lib/db";
import { useEffect } from "react";

/** Applies the admin-managed theme values from Firebase as CSS variables. */
export function ThemeVars() {
  const { config } = useSiteConfig();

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

  if (!config.theme || !config.theme.light || !config.theme.dark) return null;

  const { light, dark, radius } = config.theme;

  const buildVars = (modeObj: Record<string, string>) => {
    if (!modeObj) return "";
    return Object.entries(modeObj)
      .filter(([_, v]) => v && v.trim())
      .map(([k, v]) => `--${k}: ${v.trim()};`)
      .join("\n      ");
  };

  const css = `
    :root {
      ${buildVars(light)}
      ${radius ? `--radius: ${radius.trim()};` : ""}
    }
    .dark {
      ${buildVars(dark)}
    }
  `;

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
