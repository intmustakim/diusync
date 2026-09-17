import { useEffect } from "react";
import { useSiteConfig } from "@/lib/db";

const MAP: Record<string, string> = {
  primary: "--primary",
  secondary: "--secondary",
  accent: "--accent",
  background: "--background",
  foreground: "--foreground",
  radius: "--radius",
};

/** Applies the admin-managed theme values from Firebase as CSS variables. */
export function ThemeVars() {
  const { config } = useSiteConfig();

  useEffect(() => {
    const root = document.documentElement;
    for (const [key, cssVar] of Object.entries(MAP)) {
      const value = (config.theme as Record<string, string>)[key];
      if (value && value.trim()) root.style.setProperty(cssVar, value.trim());
      else root.style.removeProperty(cssVar);
    }
  }, [config.theme]);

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

  return null;
}
