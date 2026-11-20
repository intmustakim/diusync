"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save, Sun, Moon, Palette, Search, Sparkles, CheckCircle2 } from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import type { SiteConfig } from "@/lib/types";
import "./admin-dashboard.css";

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const isHex = value.startsWith("#") && (value.length === 7 || value.length === 4);

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold capitalize text-[var(--fg)]">
        {label.replace(/([A-Z])/g, " $1")}
      </label>
      <div className="flex items-center gap-2">
        <div
          className="relative h-10 w-10 shrink-0 rounded-xl border border-[var(--bd)] overflow-hidden cursor-pointer"
          style={{ background: value || "transparent" }}
        >
          <input
            type="color"
            value={isHex ? value : "#000000"}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            title="Pick a color"
          />
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#000000"
          className="flex-1 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
        />
      </div>
    </div>
  );
}

export function AppearancePanel() {
  const { config } = useSiteConfig();
  const [theme, setTheme] = useState<SiteConfig["theme"]>(config.theme);
  const [seo, setSeo] = useState<SiteConfig["seo"]>(config.seo);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dirty) {
      setTheme(config.theme);
      setSeo(config.seo);
    }
  }, [config, dirty]);

  const save = async () => {
    setSaving(true);
    try {
      await dbWrite.setSiteConfig({ theme, seo });
      setDirty(false);
      toast.success("Appearance and SEO settings saved successfully.");
    } catch {
      toast.error("Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="diu-admin-wrap diu-appearance-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Appearance & SEO</h1>
            <p className="diu-lead-sub">
              Fine-tune color palette tokens, UI corner radiuses, and search engine open-graph metadata.
            </p>
          </div>

          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="diu-bt p"
          >
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Color Engine</small>
          <b>Dual-Mode</b>
          <span>Light & Dark synchronized</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Border Radius</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl font-mono">{theme?.radius || "0.75rem"}</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <Palette className="h-3 w-3" /> Fluid
            </span>
          </div>
          <span>Corner curvature</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>SEO OpenGraph</small>
          <b>{seo?.title ? "Optimized" : "Default"}</b>
          <span>Social card preview</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Search Indexing</small>
          <b>Googlebot Ready</b>
          <span>Dynamic sitemap & robots</span>
        </div>
      </div>

      {/* Light Mode Colors */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sun className="h-5 w-5 text-amber-500" />
          <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
            Light Mode Color Palette
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(Object.keys(theme?.light || {}) as (keyof SiteConfig["theme"]["light"])[]).map((key) => (
            <ColorField
              key={`light-${key}`}
              label={key}
              value={theme.light[key] || ""}
              onChange={(v) => {
                setDirty(true);
                setTheme({ ...theme, light: { ...theme.light, [key]: v } });
              }}
            />
          ))}
        </div>
      </div>

      {/* Dark Mode Colors */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <div className="flex items-center gap-2">
          <Moon className="h-5 w-5 text-blue-400" />
          <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
            Dark Mode Color Palette
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(Object.keys(theme?.dark || {}) as (keyof SiteConfig["theme"]["dark"])[]).map((key) => (
            <ColorField
              key={`dark-${key}`}
              label={key}
              value={theme.dark[key] || ""}
              onChange={(v) => {
                setDirty(true);
                setTheme({ ...theme, dark: { ...theme.dark, [key]: v } });
              }}
            />
          ))}
        </div>
      </div>

      {/* Global Theme & SEO Settings */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <div className="flex items-center gap-2">
          <Search className="h-5 w-5 text-emerald-500" />
          <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
            Global Layout & Search Engine Optimization (SEO)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Global Border Radius</label>
            <input
              type="text"
              value={theme?.radius || ""}
              onChange={(e) => {
                setDirty(true);
                setTheme({ ...theme, radius: e.target.value });
              }}
              placeholder="e.g. 0.85rem"
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">SEO Page Title Template</label>
            <input
              type="text"
              value={seo?.title || ""}
              onChange={(e) => {
                setDirty(true);
                setSeo({ ...seo, title: e.target.value });
              }}
              placeholder="DIU Sync — Smart Academic Routines"
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[var(--fg)]">SEO Meta Description</label>
            <textarea
              value={seo?.description || ""}
              onChange={(e) => {
                setDirty(true);
                setSeo({ ...seo, description: e.target.value });
              }}
              rows={2}
              placeholder="Search snippet description shown on Google and WhatsApp previews..."
              className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[var(--fg)]">
              OpenGraph Social Share Title
            </label>
            <input
              type="text"
              value={seo?.ogTitle || ""}
              onChange={(e) => {
                setDirty(true);
                setSeo({
                  ...seo,
                  ogTitle: e.target.value,
                });
              }}
              placeholder="DIU Sync — Routine & Schedule System"
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[var(--fg)]">OpenGraph Social Description</label>
            <textarea
              value={seo?.ogDescription || ""}
              onChange={(e) => {
                setDirty(true);
                setSeo({ ...seo, ogDescription: e.target.value });
              }}
              rows={2}
              placeholder="Summary displayed when link is shared on Facebook, WhatsApp, or Telegram..."
              className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
