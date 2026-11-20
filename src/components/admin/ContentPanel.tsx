"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Trash2, CheckCircle2, Type, Sparkles } from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import type { SiteConfig } from "@/lib/types";
import "./admin-dashboard.css";

export function ContentPanel() {
  const { config } = useSiteConfig();
  const [draft, setDraft] = useState<SiteConfig>(config);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft(config);
  }, [config, dirty]);

  const edit = (patch: Partial<SiteConfig>) => {
    setDirty(true);
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const save = async () => {
    setSaving(true);
    try {
      await dbWrite.setSiteConfig(draft as unknown as Record<string, unknown>);
      setDirty(false);
      toast.success("Website content saved successfully.");
    } catch {
      toast.error("Could not save the changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="diu-admin-wrap diu-content-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Website Content</h1>
            <p className="diu-lead-sub">
              Manage website headings, hero text, branding assets, announcement banners, and promotional feature cards.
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
          <small>Platform Branding</small>
          <b>{draft?.branding?.siteName || "DIU Sync"}</b>
          <span>{draft?.branding?.university || "Daffodil Int. University"}</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Feature Cards</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl">{draft?.features?.length || 0}</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <CheckCircle2 className="h-3 w-3" /> Live
            </span>
          </div>
          <span>Homepage highlights</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Announcement Banner</small>
          <b>{draft?.announcement ? "Active" : "Off"}</b>
          <span>{draft?.announcement ? "Broadcasting" : "No active banner"}</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Search Suggestions</small>
          <b>{draft?.search?.examples?.length || 0} presets</b>
          <span>Autocomplete chips</span>
        </div>
      </div>

      {/* Branding Card */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
          Platform Identity & Brand Assets
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Site Name</label>
            <input
              type="text"
              value={draft?.branding?.siteName || ""}
              onChange={(e) => edit({ branding: { ...draft.branding, siteName: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">University / Institution</label>
            <input
              type="text"
              value={draft?.branding?.university || ""}
              onChange={(e) => edit({ branding: { ...draft.branding, university: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Default Department</label>
            <input
              type="text"
              value={draft?.branding?.department || ""}
              onChange={(e) => edit({ branding: { ...draft.branding, department: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Motto / Tagline</label>
            <input
              type="text"
              value={draft?.branding?.motto || ""}
              onChange={(e) => edit({ branding: { ...draft.branding, motto: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Header Logo URL</label>
            <input
              type="text"
              value={draft?.branding?.logoUrl || ""}
              onChange={(e) => edit({ branding: { ...draft.branding, logoUrl: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Poster Crest / Clean Logo URL</label>
            <input
              type="text"
              value={draft?.branding?.posterLogoUrl || ""}
              onChange={(e) => edit({ branding: { ...draft.branding, posterLogoUrl: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[var(--fg)]">
              Custom Routine Bottom Credit Line
            </label>
            <input
              type="text"
              value={draft?.branding?.creditText || ""}
              onChange={(e) => edit({ branding: { ...draft.branding, creditText: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>
        </div>
      </div>

      {/* Homepage Copy Card */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
          Homepage Hero & Search Section
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Hero Eyebrow Badge</label>
            <input
              type="text"
              value={draft?.homepage?.eyebrow || ""}
              onChange={(e) => edit({ homepage: { ...draft.homepage, eyebrow: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Hero Heading</label>
            <input
              type="text"
              value={draft?.homepage?.heading || ""}
              onChange={(e) => edit({ homepage: { ...draft.homepage, heading: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Highlighted Emphasis Words</label>
            <input
              type="text"
              value={draft?.homepage?.highlight || ""}
              onChange={(e) => edit({ homepage: { ...draft.homepage, highlight: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">CTA Button Label</label>
            <input
              type="text"
              value={draft?.homepage?.ctaText || ""}
              onChange={(e) => edit({ homepage: { ...draft.homepage, ctaText: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[var(--fg)]">Hero Subtitle</label>
            <textarea
              value={draft?.homepage?.subtitle || ""}
              onChange={(e) => edit({ homepage: { ...draft.homepage, subtitle: e.target.value } })}
              rows={2}
              className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[var(--fg)]">Top Announcement Ticker (Optional)</label>
            <input
              type="text"
              value={draft?.announcement || ""}
              onChange={(e) => edit({ announcement: e.target.value })}
              placeholder="Leave blank to disable announcement ticker"
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Search Placeholder</label>
            <input
              type="text"
              value={draft?.search?.placeholder || ""}
              onChange={(e) => edit({ search: { ...draft.search, placeholder: e.target.value } })}
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Search Suggestions (Comma separated)</label>
            <input
              type="text"
              value={(draft?.search?.examples || []).join(", ")}
              onChange={(e) =>
                edit({
                  search: {
                    ...draft.search,
                    examples: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                  },
                })
              }
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>
        </div>
      </div>

      {/* Feature Cards Card */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
              Homepage Feature Cards ({draft?.features?.length || 0})
            </h2>
            <p className="text-xs text-[var(--mut)] mt-0.5">
              Key value propositions showcased on the landing page.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              edit({
                features: [...(draft?.features || []), { title: "", description: "" }],
              })
            }
            className="diu-bt sm"
          >
            <Plus className="h-3.5 w-3.5" /> Add Feature Card
          </button>
        </div>

        <div className="space-y-3 pt-2">
          {(draft?.features || []).map((feature, index) => (
            <div
              key={index}
              className="grid grid-cols-1 sm:grid-cols-[200px_1fr_auto] gap-3 items-center p-3 rounded-xl border border-[var(--bd)] bg-[var(--card-sub)]"
            >
              <input
                type="text"
                value={feature.title}
                onChange={(e) => {
                  const next = [...draft.features];
                  next[index] = { ...next[index], title: e.target.value };
                  edit({ features: next });
                }}
                placeholder="Card Title"
                className="h-10 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-bold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />

              <input
                type="text"
                value={feature.description}
                onChange={(e) => {
                  const next = [...draft.features];
                  next[index] = { ...next[index], description: e.target.value };
                  edit({ features: next });
                }}
                placeholder="Card Description"
                className="h-10 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />

              <button
                type="button"
                onClick={() => {
                  const next = [...draft.features];
                  next.splice(index, 1);
                  edit({ features: next });
                }}
                className="diu-bt cf sm"
                style={{ width: "36px", height: "36px", padding: 0 }}
                title="Remove Card"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
