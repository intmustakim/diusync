"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Search,
  ExternalLink,
  Eye,
  Heart,
  Sparkles,
  CheckCircle2,
  X,
  Layers,
} from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import { FooterSection, FooterLink, SiteConfig } from "@/lib/types";
import { DEFAULT_FOOTER_SECTIONS } from "@/lib/defaults";
import { FooterIcon, FOOTER_ICON_CATEGORIES, FOOTER_ICON_MAP } from "@/components/FooterIcon";
import "./admin-dashboard.css";

export function FooterPanel() {
  const { config } = useSiteConfig();
  const [draft, setDraft] = useState<SiteConfig["footer"]>(config.footer);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Icon picker dialog state
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [activeTarget, setActiveTarget] = useState<{ sIdx: number; lIdx: number } | null>(null);
  const [iconSearch, setIconSearch] = useState("");

  useEffect(() => {
    if (!dirty) {
      setDraft({
        ...config.footer,
        sections: (config.footer.sections && config.footer.sections.length > 0)
          ? config.footer.sections
          : DEFAULT_FOOTER_SECTIONS,
      });
    }
  }, [config, dirty]);

  const sections: FooterSection[] = draft?.sections || DEFAULT_FOOTER_SECTIONS;

  const updateSections = (next: FooterSection[]) => {
    setDirty(true);
    setDraft((prev) => ({
      ...prev,
      sections: next,
    }));
  };

  const updateFooterField = (field: keyof SiteConfig["footer"], val: string) => {
    setDirty(true);
    setDraft((prev) => ({
      ...prev,
      [field]: val,
    }));
  };

  const save = async () => {
    setSaving(true);
    try {
      await dbWrite.setSiteSection("footer", draft);
      setDirty(false);
      toast.success("Footer settings saved successfully!");
    } catch {
      toast.error("Failed to save footer settings.");
    } finally {
      setSaving(false);
    }
  };

  // Section actions
  const addSection = () => {
    const newSec: FooterSection = {
      id: `sec-${Date.now()}`,
      title: "NEW SECTION",
      links: [
        {
          id: `l-${Date.now()}`,
          label: "New Link",
          url: "/",
          icon: "ExternalLink",
        },
      ],
    };
    updateSections([...sections, newSec]);
  };

  const deleteSection = (idx: number) => {
    const next = [...sections];
    next.splice(idx, 1);
    updateSections(next);
  };

  const moveSection = (idx: number, direction: "up" | "down") => {
    const target = direction === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    updateSections(next);
  };

  const updateSectionTitle = (idx: number, title: string) => {
    const next = [...sections];
    next[idx] = { ...next[idx], title };
    updateSections(next);
  };

  // Link actions
  const addLink = (sIdx: number) => {
    const next = [...sections];
    const newLink: FooterLink = {
      id: `l-${Date.now()}`,
      label: "New Link",
      url: "/",
      icon: "ExternalLink",
    };
    next[sIdx] = {
      ...next[sIdx],
      links: [...next[sIdx].links, newLink],
    };
    updateSections(next);
  };

  const deleteLink = (sIdx: number, lIdx: number) => {
    const next = [...sections];
    const newLinks = [...next[sIdx].links];
    newLinks.splice(lIdx, 1);
    next[sIdx] = { ...next[sIdx], links: newLinks };
    updateSections(next);
  };

  const updateLink = (sIdx: number, lIdx: number, patch: Partial<FooterLink>) => {
    const next = [...sections];
    const newLinks = [...next[sIdx].links];
    newLinks[lIdx] = { ...newLinks[lIdx], ...patch };
    next[sIdx] = { ...next[sIdx], links: newLinks };
    updateSections(next);
  };

  const openIconPicker = (sIdx: number, lIdx: number) => {
    setActiveTarget({ sIdx, lIdx });
    setIconSearch("");
    setIconPickerOpen(true);
  };

  const selectIcon = (iconName: string) => {
    if (activeTarget) {
      updateLink(activeTarget.sIdx, activeTarget.lIdx, { icon: iconName });
      setIconPickerOpen(false);
      setActiveTarget(null);
    }
  };

  const totalLinks = sections.reduce((acc, s) => acc + (s.links?.length || 0), 0);

  return (
    <div className="diu-admin-wrap diu-footer-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Footer Manager</h1>
            <p className="diu-lead-sub">
              Customize website footer navigation links, social handles, branding taglines, and copyright notices.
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
          <small>Footer Columns</small>
          <b>{sections.length}</b>
          <span>Configured columns</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Total Footer Links</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl">{totalLinks}</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <CheckCircle2 className="h-3 w-3" /> Live
            </span>
          </div>
          <span>Navigation anchors</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Brand Statement</small>
          <b>Customized</b>
          <span>Motto & copyright</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Icon Suite</small>
          <b>200+ Icons</b>
          <span>Academic & Social</span>
        </div>
      </div>

      {/* Branding Fields Card */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
          Brand Statements & Notices
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[var(--fg)]">
              Footer Brand Description
            </label>
            <textarea
              value={draft?.description || ""}
              onChange={(e) => updateFooterField("description", e.target.value)}
              placeholder="e.g. The independent student-first schedule & routine synchronization platform..."
              rows={2}
              className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Copyright Text</label>
            <input
              type="text"
              value={draft?.copyright || ""}
              onChange={(e) => updateFooterField("copyright", e.target.value)}
              placeholder="e.g. © 2026 DIU Sync. Built with care for DIU students."
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Credits / Made With</label>
            <input
              type="text"
              value={draft?.developedBy || ""}
              onChange={(e) => updateFooterField("developedBy", e.target.value)}
              placeholder="e.g. Developed by NUR SAID & Open Source Contributors"
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>
        </div>
      </div>

      {/* Sections & Links */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
            Footer Columns & Link Collections ({sections.length})
          </h2>
          <button
            type="button"
            onClick={addSection}
            className="diu-bt p sm"
          >
            <Plus className="h-3.5 w-3.5" /> Add Footer Column
          </button>
        </div>

        <div className="space-y-4">
          {sections.map((section, sIdx) => (
            <div key={section.id || sIdx} className="diu-ver-item">
              <div className="diu-ver-top border-b border-[var(--bd)] pb-4">
                <div className="flex items-center gap-2 flex-1 max-w-sm">
                  <span className="text-xs font-mono font-bold text-[var(--mut)]">#{sIdx + 1}</span>
                  <input
                    type="text"
                    value={section.title}
                    onChange={(e) => updateSectionTitle(sIdx, e.target.value)}
                    placeholder="Column Title (e.g. PLATFORM)"
                    className="h-9 px-3 rounded-xl border border-[var(--bd)] bg-[var(--sub)] text-xs font-bold uppercase tracking-wider text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                  <span className="diu-rtn-tag">
                    {section.links.length} links
                  </span>
                </div>

                <div className="diu-ver-actions">
                  <button
                    type="button"
                    disabled={sIdx === 0}
                    onClick={() => moveSection(sIdx, "up")}
                    className="diu-bt sm"
                    title="Move column left/up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={sIdx === sections.length - 1}
                    onClick={() => moveSection(sIdx, "down")}
                    className="diu-bt sm"
                    title="Move column right/down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSection(sIdx)}
                    className="diu-bt cf sm"
                    title="Delete column"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Links List */}
              <div className="pt-4 space-y-2.5">
                {section.links.map((link, lIdx) => (
                  <div
                    key={link.id || lIdx}
                    className="grid grid-cols-1 sm:grid-cols-[auto_1fr_1.5fr_auto] gap-2 items-center p-2.5 rounded-xl border border-[var(--bd)] bg-[var(--card-sub)]"
                  >
                    <button
                      type="button"
                      onClick={() => openIconPicker(sIdx, lIdx)}
                      className="h-9 w-9 flex items-center justify-center rounded-lg border border-[var(--bd)] bg-[var(--sub)] text-[var(--fg)] hover:border-[var(--fg)]"
                      title="Change Icon"
                    >
                      <FooterIcon name={link.icon || "ExternalLink"} className="h-4 w-4" />
                    </button>

                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) => updateLink(sIdx, lIdx, { label: e.target.value })}
                      placeholder="Label"
                      className="h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />

                    <input
                      type="text"
                      value={link.url}
                      onChange={(e) => updateLink(sIdx, lIdx, { url: e.target.value })}
                      placeholder="/link or https://..."
                      className="h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />

                    <button
                      type="button"
                      onClick={() => deleteLink(sIdx, lIdx)}
                      className="diu-bt cf sm"
                      style={{ width: "32px", height: "32px", padding: 0 }}
                      title="Remove link"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addLink(sIdx)}
                  className="diu-bt sm w-full mt-2"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Link to {section.title || "Column"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Icon Picker Modal */}
      {iconPickerOpen && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIconPickerOpen(false);
          }}
        >
          <div className="diu-modal-box max-w-lg animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <h3 className="text-base font-bold text-[var(--fg)]">Choose Footer Icon</h3>
              <button
                type="button"
                onClick={() => setIconPickerOpen(false)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--mut)]" />
                <input
                  type="text"
                  value={iconSearch}
                  onChange={(e) => setIconSearch(e.target.value)}
                  placeholder="Search 200+ icons (e.g. facebook, book, mail)..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--bd)] bg-[var(--sub)] text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-64 overflow-y-auto p-1">
                {Object.keys(FOOTER_ICON_MAP)
                  .filter((name) => !iconSearch || name.toLowerCase().includes(iconSearch.toLowerCase()))
                  .map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => selectIcon(iconName)}
                      className="flex flex-col items-center justify-center p-2 rounded-xl border border-[var(--bd)] bg-[var(--sub)] hover:border-[var(--fg)] text-[var(--fg)] transition-all"
                      title={iconName}
                    >
                      <FooterIcon name={iconName} className="h-4 w-4 mb-1" />
                      <span className="text-[9px] text-[var(--mut)] truncate max-w-full">
                        {iconName}
                      </span>
                    </button>
                  ))}
              </div>
            </div>

            <div className="diu-modal-footer">
              <button
                type="button"
                onClick={() => setIconPickerOpen(false)}
                className="diu-bt sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
