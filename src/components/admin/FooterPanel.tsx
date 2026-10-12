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
} from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import { FooterSection, FooterLink, SiteConfig } from "@/lib/types";
import { DEFAULT_FOOTER_SECTIONS } from "@/lib/defaults";
import { AdminButton, Card, Field, Panel } from "./ui";
import { FooterIcon, FOOTER_ICON_CATEGORIES, FOOTER_ICON_MAP } from "@/components/FooterIcon";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
    } catch (e) {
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
          label: "Example Link",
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

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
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
    const links = [...next[sIdx].links];
    links.push({
      id: `l-${Date.now()}`,
      label: "New Link",
      url: "/",
      icon: "ExternalLink",
    });
    next[sIdx] = { ...next[sIdx], links };
    updateSections(next);
  };

  const updateLink = (sIdx: number, lIdx: number, patch: Partial<FooterLink>) => {
    const next = [...sections];
    const links = [...next[sIdx].links];
    links[lIdx] = { ...links[lIdx], ...patch };
    next[sIdx] = { ...next[sIdx], links };
    updateSections(next);
  };

  const deleteLink = (sIdx: number, lIdx: number) => {
    const next = [...sections];
    const links = [...next[sIdx].links];
    links.splice(lIdx, 1);
    next[sIdx] = { ...next[sIdx], links };
    updateSections(next);
  };

  const moveLink = (sIdx: number, lIdx: number, dir: -1 | 1) => {
    const target = lIdx + dir;
    if (target < 0 || target >= sections[sIdx].links.length) return;
    const next = [...sections];
    const links = [...next[sIdx].links];
    const [moved] = links.splice(lIdx, 1);
    links.splice(target, 0, moved);
    next[sIdx] = { ...next[sIdx], links };
    updateSections(next);
  };

  const openIconPicker = (sIdx: number, lIdx: number) => {
    setActiveTarget({ sIdx, lIdx });
    setIconSearch("");
    setIconPickerOpen(true);
  };

  const pickIcon = (iconName: string) => {
    if (activeTarget) {
      updateLink(activeTarget.sIdx, activeTarget.lIdx, { icon: iconName });
    }
    setIconPickerOpen(false);
  };

  // Filter icons based on search query
  const allIconKeys = Object.keys(FOOTER_ICON_MAP);
  const filteredIconKeys = iconSearch
    ? allIconKeys.filter((k) => k.toLowerCase().includes(iconSearch.toLowerCase()))
    : [];

  return (
    <Panel
      title="Footer Manager"
      description="Manage the multi-column footer sections, links, icons, and copyright text."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <AdminButton onClick={() => void save()} disabled={!dirty || saving}>
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
          </AdminButton>
        </div>
      }
    >
      {/* Sections Management */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2">
            <span>Footer Columns & Sections</span>
            <span className="text-xs font-normal text-muted-foreground">({sections.length} sections)</span>
          </h2>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Section
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {sections.map((section, sIdx) => (
            <Card key={section.id || sIdx} className="space-y-4 relative border-border/80">
              {/* Section Header */}
              <div className="flex items-center justify-between border-b border-border/50 pb-3 gap-2">
                <div className="flex-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Section {sIdx + 1} Title
                  </label>
                  <input
                    type="text"
                    value={section.title}
                    onChange={(e) => updateSectionTitle(sIdx, e.target.value)}
                    placeholder="e.g. TOOLS, RESOURCES, SOCIAL"
                    className="w-full text-sm font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-lg border border-input bg-background focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 pt-4">
                  <button
                    type="button"
                    title="Move section left / up"
                    onClick={() => moveSection(sIdx, -1)}
                    disabled={sIdx === 0}
                    className="p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30 rounded hover:bg-secondary transition-colors"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Move section right / down"
                    onClick={() => moveSection(sIdx, 1)}
                    disabled={sIdx === sections.length - 1}
                    className="p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30 rounded hover:bg-secondary transition-colors"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Delete section"
                    onClick={() => deleteSection(sIdx)}
                    className="p-1.5 text-destructive hover:bg-destructive/10 rounded transition-colors ml-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Links list in section */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Links ({section.links.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => addLink(sIdx)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Add Link
                  </button>
                </div>

                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {section.links.map((link, lIdx) => (
                    <div
                      key={link.id || lIdx}
                      className="group flex items-center gap-2 p-2 rounded-xl border border-border/60 bg-background/50 hover:border-primary/40 hover:bg-background transition-all"
                    >
                      {/* Icon selector button */}
                      <button
                        type="button"
                        onClick={() => openIconPicker(sIdx, lIdx)}
                        title="Click to change icon"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:border-primary hover:bg-primary/10 transition-colors shadow-xs"
                      >
                        <FooterIcon name={link.icon} className="h-4 w-4 text-primary" />
                      </button>

                      {/* Label Input */}
                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          value={link.label}
                          onChange={(e) => updateLink(sIdx, lIdx, { label: e.target.value })}
                          placeholder="Label (e.g. Image Tools)"
                          className="w-full text-xs font-medium px-2 py-1 rounded border border-input/60 bg-transparent focus:bg-background focus:border-primary outline-none"
                        />
                        <input
                          type="text"
                          value={link.url}
                          onChange={(e) => updateLink(sIdx, lIdx, { url: e.target.value })}
                          placeholder="URL (e.g. /notes, https://...)"
                          className="w-full text-[11px] text-muted-foreground px-2 py-0.5 rounded border border-transparent focus:border-input focus:bg-background outline-none font-mono"
                        />
                      </div>

                      {/* Link controls */}
                      <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => moveLink(sIdx, lIdx, -1)}
                          disabled={lIdx === 0}
                          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-20 rounded"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveLink(sIdx, lIdx, 1)}
                          disabled={lIdx === section.links.length - 1}
                          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-20 rounded"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLink(sIdx, lIdx)}
                          className="p-1 text-destructive hover:bg-destructive/10 rounded"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* General Settings */}
      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-bold flex items-center gap-2">
          <span>General Footer Information</span>
        </h2>
        <div className="sm:col-span-2">
          <Field
            label="Copyright Text"
            value={draft.copyright || ""}
            onChange={(v) => updateFooterField("copyright", v)}
            placeholder="© Built for the students of DIU..."
          />
        </div>
        <div className="sm:col-span-2">
          <Field
            label="Developed By Text / Credits"
            value={draft.developedBy || ""}
            onChange={(v) => updateFooterField("developedBy", v)}
            placeholder="Developed with ❤️ by Students"
          />
        </div>
      </Card>

      {/* Live Preview Card */}
      <Card className="space-y-4 bg-background border-dashed border-border">
        <div className="flex items-center justify-between border-b border-border/50 pb-2">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" />
            Live Footer Preview
          </h2>
          <span className="text-xs text-muted-foreground">Changes update instantly below</span>
        </div>

        <div className="rounded-xl border border-dashed border-border/80 p-6 sm:p-8 bg-card/60">
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 ${
              sections.filter((s) => s.title.trim().toUpperCase() !== "TOOLS").length <= 3
                ? "lg:grid-cols-4"
                : "lg:grid-cols-5"
            } gap-6 lg:gap-5 xl:gap-6 items-start`}
          >
            {/* Brand Block */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20 shadow-xs shrink-0 relative overflow-hidden">
                  <Image 
                    src={config.branding.logoUrl || "/favicon.ico"} 
                    className="h-5 w-5 object-contain" 
                    alt="Logo" 
                    width={20}
                    height={20}
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-foreground truncate">
                    {config.branding.siteName || "DIU Sync"}
                  </h3>
                  <p className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                    {config.branding.university || "DAFFODIL INTERNATIONAL UNIVERSITY"}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed max-w-[200px]">
                {draft.description || config.footer.description || "Official class routine portal for every department of DIU."}
              </p>
              <div className="pt-0.5">
                <span className="inline-block px-2 py-0.5 bg-red-500/10 text-red-500 text-[8.5px] font-bold uppercase tracking-wider rounded border border-red-500/20">
                  UNOFFICIAL PLATFORM
                </span>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-blue-500 max-w-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0"></span>
                  <span className="truncate">ALGORITHMIC ENGINE · V3.0</span>
                </span>
              </div>
            </div>

            {/* Link Sections as Direct Grid Siblings (All in One Row) */}
            {sections
              .filter((s) => s.title.trim().toUpperCase() !== "TOOLS")
              .map((section, idx) => (
                <div key={idx} className="space-y-2.5">
                  <p className="text-[11px] font-bold tracking-wider uppercase text-foreground/90">
                    {section.title}
                  </p>
                  <ul className="space-y-1.5">
                    {section.links.map((link, lIdx) => (
                      <li key={lIdx} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <FooterIcon name={link.icon} className="h-3 w-3 text-primary shrink-0" />
                        <span className="truncate">{link.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
          <div className="mt-8 pt-4 border-t border-dashed border-border/50 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground/80">
            <p>{draft.copyright || "© Built for the students of DIU..."}</p>
            <p>{draft.developedBy || "Developed with ❤️ by Students"}</p>
          </div>
        </div>
      </Card>

      {/* Icon Picker Dialog */}
      <Dialog open={iconPickerOpen} onOpenChange={setIconPickerOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-6">
          <DialogHeader className="pb-3 border-b border-border">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Choose an Icon
            </DialogTitle>
          </DialogHeader>

          {/* Search box */}
          <div className="relative mt-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={iconSearch}
              onChange={(e) => setIconSearch(e.target.value)}
              placeholder="Search icons (e.g. image, pdf, code, heart, github, bug)..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-input bg-background focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            />
          </div>

          {/* Custom icon direct entry */}
          <div className="flex items-center gap-2 mt-2 p-2 rounded-lg bg-secondary/30">
            <span className="text-xs text-muted-foreground">Direct name:</span>
            <input
              type="text"
              placeholder="e.g. FileText, Github, Mail"
              className="flex-1 text-xs px-2 py-1 rounded border border-input bg-background outline-none font-mono"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.target as HTMLInputElement).value) {
                  pickIcon((e.target as HTMLInputElement).value);
                }
              }}
            />
          </div>

          {/* Icons Grid */}
          <div className="flex-1 overflow-y-auto mt-3 space-y-4 pr-1">
            {iconSearch ? (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">Search Results</p>
                {filteredIconKeys.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">No matching icons found.</p>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {filteredIconKeys.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => pickIcon(name)}
                        className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-border/60 bg-card hover:border-primary hover:bg-primary/10 transition-colors gap-1.5 text-center group"
                      >
                        <FooterIcon name={name} className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                        <span className="text-[10px] font-medium text-muted-foreground group-hover:text-foreground truncate w-full">
                          {name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              FOOTER_ICON_CATEGORIES.map((cat) => (
                <div key={cat.category} className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {cat.category}
                  </p>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {cat.icons.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => pickIcon(name)}
                        className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-border/60 bg-card hover:border-primary hover:bg-primary/10 transition-colors gap-1.5 text-center group"
                      >
                        <FooterIcon name={name} className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                        <span className="text-[10px] font-medium text-muted-foreground group-hover:text-foreground truncate w-full">
                          {name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
