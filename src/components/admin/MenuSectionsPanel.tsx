"use client";

import { useState } from "react";
import { toast } from "sonner";
import { 
  LayoutList, Link as LinkIcon, Plus, Trash2, Pencil, ChevronDown, ChevronUp,
  GraduationCap, BookOpen, Library, FileText, FileQuestion, FileSearch,
  CheckSquare, ListTodo, Calendar, LayoutDashboard,
  Building2, Network, Database, Globe, Briefcase, Server, Cloud,
  Monitor, Smartphone, Laptop, Video,
  MessagesSquare, MessageCircle, Mail, Phone,
  MapPin, Map, Navigation, Heart, Star, Award, Shield, Zap,
  Coffee, Music, Camera, Image, Settings, ShoppingCart, Calculator, Droplet, Activity,
  ExternalLink, X, CheckCircle2, Layers
} from "lucide-react";
import { 
  FaFacebook, FaInstagram, FaTwitter, FaLinkedin, FaGithub, 
  FaYoutube, FaDiscord, FaTwitch, FaSlack, FaTrello, FaFigma 
} from "react-icons/fa";
import { dbWrite, useMenuSections } from "@/lib/db";
import { MenuSection, MenuLink } from "@/lib/types";
import "./admin-dashboard.css";

const AVAILABLE_ICONS = [
  "GraduationCap", "BookOpen", "Library", "FileText", "FileQuestion", "FileSearch",
  "CheckSquare", "ListTodo", "Calendar", "LayoutDashboard",
  "Building2", "Network", "Database", "Globe", "Briefcase", "Server", "Cloud",
  "Monitor", "Smartphone", "Laptop", "Video",
  "MessagesSquare", "MessageCircle", "Mail", "Phone",
  "Facebook", "Twitter", "Instagram", "Linkedin", "Github", "Youtube", "Discord", "Twitch", "Figma", "Slack", "Trello",
  "Link", "MapPin", "Map", "Navigation", "Heart", "Star", "Award", "Shield", "Zap",
  "Coffee", "Music", "Camera", "Image", "Settings", "ShoppingCart", "Calculator", "Droplet", "Activity"
];

const IconMap: Record<string, any> = {
  GraduationCap, BookOpen, Library, FileText, FileQuestion, FileSearch,
  CheckSquare, ListTodo, Calendar, LayoutDashboard,
  Building2, Network, Database, Globe, Briefcase, Server, Cloud,
  Monitor, Smartphone, Laptop, Video,
  MessagesSquare, MessageCircle, Mail, Phone,
  Link: LinkIcon, MapPin, Map, Navigation, Heart, Star, Award, Shield, Zap,
  Coffee, Music, Camera, Image, Settings, ShoppingCart, Calculator, Droplet, Activity,
  Facebook: FaFacebook, Instagram: FaInstagram, Twitter: FaTwitter,
  Linkedin: FaLinkedin, Github: FaGithub, Youtube: FaYoutube,
  Discord: FaDiscord, Twitch: FaTwitch, Slack: FaSlack, 
  Trello: FaTrello, Figma: FaFigma
};

const AVAILABLE_COLORS = [
  { name: "Blue", class: "bg-blue-500/10 text-blue-500" },
  { name: "Cyan", class: "bg-cyan-500/10 text-cyan-500" },
  { name: "Emerald", class: "bg-emerald-500/10 text-emerald-500" },
  { name: "Rose", class: "bg-rose-500/10 text-rose-500" },
  { name: "Violet", class: "bg-violet-500/10 text-violet-500" },
  { name: "Orange", class: "bg-orange-500/10 text-orange-500" },
  { name: "Amber", class: "bg-amber-500/10 text-amber-500" },
  { name: "Teal", class: "bg-teal-500/10 text-teal-500" },
];

export function MenuSectionsPanel() {
  const { menuSections, loading } = useMenuSections();
  const [sectionTitle, setSectionTitle] = useState("");
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [confirmingSection, setConfirmingSection] = useState<string | null>(null);

  // Link Editor State
  const [editingLinkForSection, setEditingLinkForSection] = useState<string | null>(null);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkDesc, setLinkDesc] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkIcon, setLinkIcon] = useState(AVAILABLE_ICONS[0]);
  const [linkColor, setLinkColor] = useState(AVAILABLE_COLORS[0].class);
  const [linkSize, setLinkSize] = useState<"short" | "long">("short");
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);

  const addSection = async () => {
    const trimmed = sectionTitle.trim();
    if (!trimmed) {
      toast.error("Please provide a section title.");
      return;
    }
    await dbWrite.saveMenuSection({
      title: trimmed,
      order: menuSections.length,
      links: [],
    });
    setSectionTitle("");
    toast.success("Menu section added.");
  };

  const removeSection = async (id: string) => {
    await dbWrite.deleteMenuSection(id);
    setConfirmingSection(null);
    toast.success("Section removed.");
  };

  const saveEditedSection = async (section: MenuSection) => {
    await dbWrite.saveMenuSection(section);
    setEditingSection(null);
    toast.success("Section updated.");
  };

  const moveSection = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= menuSections.length) return;

    const current = menuSections[index];
    const target = menuSections[targetIndex];

    await Promise.all([
      dbWrite.saveMenuSection({ ...current, order: target.order }),
      dbWrite.saveMenuSection({ ...target, order: current.order }),
    ]);
    toast.success("Section reordered.");
  };

  const openLinkEditor = (sectionId: string, link?: MenuLink) => {
    setEditingLinkForSection(sectionId);
    if (link) {
      setEditingLinkId(link.id);
      setLinkTitle(link.title);
      setLinkDesc(link.description || "");
      setLinkUrl(link.url);
      setLinkIcon(link.iconName || AVAILABLE_ICONS[0]);
      setLinkColor(link.colorCode || AVAILABLE_COLORS[0].class);
      setLinkSize(link.size || "short");
    } else {
      setEditingLinkId(null);
      setLinkTitle("");
      setLinkDesc("");
      setLinkUrl("");
      setLinkIcon(AVAILABLE_ICONS[0]);
      setLinkColor(AVAILABLE_COLORS[0].class);
      setLinkSize("short");
    }
  };

  const saveLink = async (section: MenuSection) => {
    if (!linkTitle.trim() || !linkUrl.trim()) {
      toast.error("Title and URL are required for menu links.");
      return;
    }

    const newLink: MenuLink = {
      id: editingLinkId || `link_${Date.now()}`,
      title: linkTitle.trim(),
      description: linkDesc.trim() || "",
      url: linkUrl.trim(),
      iconName: linkIcon,
      colorCode: linkColor,
      size: linkSize,
    };

    let updatedLinks = section.links || [];
    if (editingLinkId) {
      updatedLinks = updatedLinks.map((l) => (l.id === editingLinkId ? newLink : l));
    } else {
      updatedLinks = [...updatedLinks, newLink];
    }

    await dbWrite.saveMenuSection({
      ...section,
      links: updatedLinks,
    });

    setEditingLinkForSection(null);
    toast.success(editingLinkId ? "Link updated." : "Link added to section.");
  };

  const removeLink = async (section: MenuSection, linkId: string) => {
    const updatedLinks = (section.links || []).filter((l) => l.id !== linkId);
    await dbWrite.saveMenuSection({
      ...section,
      links: updatedLinks,
    });
    toast.success("Link removed.");
  };

  const totalLinks = menuSections.reduce((acc, s) => acc + (s.links?.length || 0), 0);

  return (
    <div className="diu-admin-wrap diu-menu-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Menu Manager</h1>
            <p className="diu-lead-sub">
              Organize public navigation categories and quick service shortcuts visible in the site&apos;s drawer menu.
            </p>
          </div>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Total Sections</small>
          <b>{menuSections.length}</b>
          <span>Menu categories</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Total Navigation Links</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl">{totalLinks}</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <CheckCircle2 className="h-3 w-3" /> Live
            </span>
          </div>
          <span>Interactive shortcuts</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Navigation Sync</small>
          <b>Realtime</b>
          <span>Instant client update</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Visual Styling</small>
          <b>Icons & Color</b>
          <span>Multi-tone tags</span>
        </div>
      </div>

      {/* Add New Section Card */}
      <div className="diu-card p-6 mt-6">
        <h2 className="text-base font-bold text-[var(--fg)] tracking-tight mb-1">
          Create Navigation Section
        </h2>
        <p className="text-xs text-[var(--mut)] mb-4">
          Add a high-level grouping header (e.g. &quot;Academic Portals&quot;, &quot;Quick Tools&quot;).
        </p>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={sectionTitle}
            onChange={(e) => setSectionTitle(e.target.value)}
            placeholder="e.g. Academic Portals & ERP"
            className="flex-1 h-11 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--fg)]"
          />
          <button
            type="button"
            onClick={() => void addSection()}
            className="diu-bt p h-11 shrink-0"
          >
            <Plus className="h-4 w-4" /> Add Section
          </button>
        </div>
      </div>

      {/* Sections List */}
      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--mut)]">
            Loading menu structure...
          </div>
        ) : menuSections.length === 0 ? (
          <div className="diu-card diu-doc-em p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sub)] text-[var(--mut)]">
              <LayoutList className="h-7 w-7" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-bold text-[var(--fg)]">No menu sections configured</h3>
              <p className="mt-1 text-xs text-[var(--mut)]">
                Create your first navigation category using the form above.
              </p>
            </div>
          </div>
        ) : (
          menuSections.map((section, idx) => {
            const isEditingTitle = editingSection === section.id;
            const isAddingLink = editingLinkForSection === section.id;
            const isConfirming = confirmingSection === section.id;
            const links = section.links || [];

            return (
              <div key={section.id} className="diu-ver-item">
                <div className="diu-ver-top border-b border-[var(--bd)] pb-4">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[var(--mut)]">#{idx + 1}</span>
                    {isEditingTitle ? (
                      <input
                        type="text"
                        defaultValue={section.title}
                        onBlur={(e) => void saveEditedSection({ ...section, title: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            void saveEditedSection({ ...section, title: (e.target as HTMLInputElement).value });
                          }
                        }}
                        autoFocus
                        className="h-9 px-2.5 rounded-lg border border-[var(--fg)] bg-[var(--sub)] text-sm font-bold text-[var(--fg)] outline-none"
                      />
                    ) : (
                      <h3 className="text-base font-bold text-[var(--fg)] tracking-tight">
                        {section.title}
                      </h3>
                    )}
                    <span className="diu-rtn-tag ml-1">
                      {links.length} {links.length === 1 ? "link" : "links"}
                    </span>
                  </div>

                  <div className="diu-ver-actions">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void moveSection(idx, "up")}
                      className="diu-bt sm"
                      title="Move Up"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === menuSections.length - 1}
                      onClick={() => void moveSection(idx, "down")}
                      className="diu-bt sm"
                      title="Move Down"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSection(isEditingTitle ? null : section.id)}
                      className="diu-bt sm"
                    >
                      <Pencil className="h-3.5 w-3.5" /> {isEditingTitle ? "Done" : "Rename"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingSection(section.id)}
                      className="diu-bt cf sm"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Section Delete Confirmation */}
                {isConfirming && (
                  <div className="diu-ver-confirm">
                    <p>Delete section &quot;{section.title}&quot; and all of its links?</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void removeSection(section.id)}
                        className="diu-bt cf sm"
                      >
                        Yes, Delete Section
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingSection(null)}
                        className="diu-bt sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Links Inside Section */}
                <div className="pt-4 space-y-3">
                  {links.length === 0 ? (
                    <div className="text-xs text-[var(--mut)] py-2">
                      No links in this section yet. Click below to add one.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {links.map((link) => {
                        const IconComponent = IconMap[link.iconName || "Link"] || LinkIcon;

                        return (
                          <div
                            key={link.id}
                            className="flex items-start justify-between gap-3 p-3 rounded-xl border border-[var(--bd)] bg-[var(--card-sub)]"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div className={`p-2 rounded-lg shrink-0 ${link.colorCode || "bg-blue-500/10 text-blue-500"}`}>
                                <IconComponent className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold text-[var(--fg)] truncate">
                                  {link.title}
                                </h4>
                                {link.description && (
                                  <p className="text-[11px] text-[var(--mut)] truncate">
                                    {link.description}
                                  </p>
                                )}
                                <span className="text-[10px] font-mono text-[var(--mut)] block truncate mt-0.5">
                                  {link.url}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openLinkEditor(section.id, link)}
                                className="diu-bt sm"
                                style={{ width: "28px", height: "28px", padding: 0 }}
                                title="Edit Link"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void removeLink(section, link.id)}
                                className="diu-bt cf sm"
                                style={{ width: "28px", height: "28px", padding: 0 }}
                                title="Delete Link"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add Link Trigger */}
                  {!isAddingLink && (
                    <button
                      type="button"
                      onClick={() => openLinkEditor(section.id)}
                      className="diu-bt sm w-full mt-2"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Link to {section.title}
                    </button>
                  )}
                </div>

                {/* Link Editor Drawer / Form */}
                {isAddingLink && (
                  <div className="mt-4 pt-4 border-t border-[var(--bd)] rounded-2xl bg-[var(--sub)] p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[var(--fg)] uppercase tracking-wider">
                        {editingLinkId ? "Edit Link" : "Add New Link"}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEditingLinkForSection(null)}
                        className="diu-bt sm"
                        style={{ width: "28px", height: "28px", padding: 0 }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Link Title</label>
                        <input
                          type="text"
                          value={linkTitle}
                          onChange={(e) => setLinkTitle(e.target.value)}
                          placeholder="e.g. Student Portal ERP"
                          className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Destination URL</label>
                        <input
                          type="text"
                          value={linkUrl}
                          onChange={(e) => setLinkUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Short Description (Optional)</label>
                        <input
                          type="text"
                          value={linkDesc}
                          onChange={(e) => setLinkDesc(e.target.value)}
                          placeholder="Check grades and fees"
                          className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-[var(--mut)]">Icon</label>
                          <select
                            value={linkIcon}
                            onChange={(e) => setLinkIcon(e.target.value)}
                            className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                          >
                            {AVAILABLE_ICONS.map((ic) => (
                              <option key={ic} value={ic}>{ic}</option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-[var(--mut)]">Color Preset</label>
                          <select
                            value={linkColor}
                            onChange={(e) => setLinkColor(e.target.value)}
                            className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                          >
                            {AVAILABLE_COLORS.map((col) => (
                              <option key={col.name} value={col.class}>{col.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingLinkForSection(null)}
                        className="diu-bt sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveLink(section)}
                        className="diu-bt p sm"
                      >
                        {editingLinkId ? "Save Changes" : "Add Link"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
