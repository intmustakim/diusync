import { useState } from "react";
import { toast } from "sonner";
import { 
  LayoutList, Link as LinkIcon, Plus, Trash2, Pencil, ChevronDown, ChevronUp,
  // Academics & Tools
  GraduationCap, BookOpen, Library, FileText, FileQuestion, FileSearch,
  CheckSquare, ListTodo, Calendar, LayoutDashboard,
  // Organization & Tech
  Building2, Network, Database, Globe, Briefcase, Server, Cloud,
  Monitor, Smartphone, Laptop, Video,
  // Social & Communication
  MessagesSquare, MessageCircle, Mail, Phone,
  // UI & Utility
  MapPin, Map, Navigation, Heart, Star, Award, Shield, Zap,
  Coffee, Music, Camera, Image, Settings, ShoppingCart, Calculator, Droplet, Activity
} from "lucide-react";
import { 
  FaFacebook, FaInstagram, FaTwitter, FaLinkedin, FaGithub, 
  FaYoutube, FaDiscord, FaTwitch, FaSlack, FaTrello, FaFigma 
} from "react-icons/fa";
import { dbWrite, useMenuSections } from "@/lib/db";
import { AdminButton, Card, Field, Panel } from "./ui";
import { MenuSection, MenuLink } from "@/lib/types";

// Predefined available icons for the menu links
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
  // Social Media
  Facebook: FaFacebook, Instagram: FaInstagram, Twitter: FaTwitter,
  Linkedin: FaLinkedin, Github: FaGithub, Youtube: FaYoutube,
  Discord: FaDiscord, Twitch: FaTwitch, Slack: FaSlack, 
  Trello: FaTrello, Figma: FaFigma
};

// Predefined tailwind color combinations for the icons
const AVAILABLE_COLORS = [
  { name: "Blue", class: "bg-blue-500/10 text-blue-500" },
  { name: "Primary", class: "bg-primary/10 text-primary" },
  { name: "Cyan", class: "bg-cyan-500/10 text-cyan-500" },
  { name: "Rose", class: "bg-rose-500/10 text-rose-500" },
  { name: "Violet", class: "bg-violet-500/10 text-violet-500" },
  { name: "Orange", class: "bg-orange-500/10 text-orange-500" },
  { name: "Teal", class: "bg-teal-500/10 text-teal-500" },
  { name: "Emerald", class: "bg-emerald-500/10 text-emerald-500" },
  { name: "Amber", class: "bg-amber-500/10 text-amber-500" },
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
    toast.success("Section added.");
  };

  const removeSection = async (id: string) => {
    await dbWrite.deleteMenuSection(id);
    setConfirmingSection(null);
    toast.success("Section removed.");
  };

  const openLinkEditor = (sectionId: string, linkToEdit?: MenuLink) => {
    setEditingLinkForSection(sectionId);
    if (linkToEdit) {
      setEditingLinkId(linkToEdit.id);
      setLinkTitle(linkToEdit.title);
      setLinkDesc(linkToEdit.description);
      setLinkUrl(linkToEdit.url);
      setLinkIcon(linkToEdit.iconName);
      setLinkColor(linkToEdit.colorCode);
      setLinkSize(linkToEdit.size || "short");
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
      toast.error("Title and URL are required.");
      return;
    }

    const newLink: MenuLink = {
      id: editingLinkId || Math.random().toString(36).substring(2, 9),
      title: linkTitle.trim(),
      description: linkDesc.trim(),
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
    toast.success("Link saved.");
  };

  const deleteLink = async (section: MenuSection, linkId: string) => {
    const updatedLinks = (section.links || []).filter(l => l.id !== linkId);
    await dbWrite.saveMenuSection({
      ...section,
      links: updatedLinks,
    });
    toast.success("Link removed.");
  };

  const moveLink = async (section: MenuSection, index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    const links = [...(section.links || [])];
    if (newIndex < 0 || newIndex >= links.length) return;

    const temp = links[index];
    links[index] = links[newIndex];
    links[newIndex] = temp;

    await dbWrite.saveMenuSection({
      ...section,
      links,
    });
  };

  const moveSection = async (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= menuSections.length) return;
    
    const sections = [...menuSections];
    const temp = sections[index];
    sections[index] = sections[newIndex];
    sections[newIndex] = temp;
    
    // Update orders in DB
    for (let i = 0; i < sections.length; i++) {
       if (sections[i].order !== i) {
          await dbWrite.saveMenuSection({ ...sections[i], order: i });
       }
    }
  };

  if (loading) return <div className="p-4 text-muted-foreground">Loading menu sections...</div>;

  return (
    <Panel
      title="Menu Sections"
      description="Manage the dynamic sections and links on the Menu/Explore page."
    >
      <Card>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Field
            label="New Section Title"
            value={sectionTitle}
            onChange={setSectionTitle}
            placeholder="e.g. Academic Tools"
          />
          <div className="pb-0.5">
            <AdminButton onClick={() => void addSection()}>
              <Plus className="h-4 w-4" /> Add Section
            </AdminButton>
          </div>
        </div>
      </Card>

      <div className="mt-6 flex flex-col gap-4">
        {menuSections.length === 0 ? (
          <p className="text-sm text-muted-foreground">No dynamic sections added yet.</p>
        ) : (
          menuSections.map((section, index) => (
            <Card key={section.id}>
              <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
                <div className="flex items-center gap-3">
                  <LayoutList className="h-5 w-5 text-primary" />
                  <h3 className="font-bold text-lg">{section.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <AdminButton variant="ghost" onClick={() => moveSection(index, -1)} disabled={index === 0}>
                    <ChevronUp className="h-4 w-4" />
                  </AdminButton>
                  <AdminButton variant="ghost" onClick={() => moveSection(index, 1)} disabled={index === menuSections.length - 1}>
                    <ChevronDown className="h-4 w-4" />
                  </AdminButton>
                  <AdminButton
                    variant="danger"
                    onClick={() => setConfirmingSection(section.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </AdminButton>
                </div>
              </div>

              {confirmingSection === section.id && (
                <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
                  <p className="text-sm">Remove this entire section?</p>
                  <div className="mt-3 flex gap-2">
                    <AdminButton variant="danger" onClick={() => void removeSection(section.id)}>Yes, remove</AdminButton>
                    <AdminButton variant="ghost" onClick={() => setConfirmingSection(null)}>Cancel</AdminButton>
                  </div>
                </div>
              )}

              {/* Links List */}
              <div className="flex flex-col gap-2 mb-4">
                {(!section.links || section.links.length === 0) ? (
                  <p className="text-xs text-muted-foreground italic">No links in this section yet.</p>
                ) : (
                  section.links.map((link, linkIndex) => (
                    <div key={link.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/20">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${link.colorCode}`}>
                           <LinkIcon className="h-4 w-4" />
                        </div>
                        <div>
                           <p className="font-semibold text-sm">
                             {link.title}
                             {link.size === "long" && <span className="ml-2 text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">Long</span>}
                           </p>
                           <p className="text-xs text-muted-foreground">{link.url}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <AdminButton variant="ghost" onClick={() => moveLink(section, linkIndex, -1)} disabled={linkIndex === 0}>
                           <ChevronUp className="h-4 w-4" />
                        </AdminButton>
                        <AdminButton variant="ghost" onClick={() => moveLink(section, linkIndex, 1)} disabled={linkIndex === section.links!.length - 1}>
                           <ChevronDown className="h-4 w-4" />
                        </AdminButton>
                        <AdminButton variant="secondary" onClick={() => openLinkEditor(section.id, link)}>
                           <Pencil className="h-4 w-4" />
                        </AdminButton>
                        <AdminButton variant="danger" onClick={() => void deleteLink(section, link.id)}>
                           <Trash2 className="h-4 w-4" />
                        </AdminButton>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Link Editor */}
              {editingLinkForSection === section.id ? (
                <div className="mt-4 p-4 rounded-xl border border-border bg-secondary/40">
                  <h4 className="font-semibold mb-4">{editingLinkId ? "Edit Link" : "Add Link"}</h4>
                  <div className="grid gap-3 sm:grid-cols-2 mb-3">
                    <Field label="Title" value={linkTitle} onChange={setLinkTitle} placeholder="e.g. Student Portal" />
                    <Field label="URL" value={linkUrl} onChange={setLinkUrl} placeholder="e.g. https://student.diu.edu.bd" />
                  </div>
                  <div className="mb-4">
                    <Field label="Description (Optional)" value={linkDesc} onChange={setLinkDesc} placeholder="e.g. Access your student dashboard" />
                  </div>
                  
                  <div className="mb-4">
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">Link Size</label>
                    <select 
                      value={linkSize} 
                      onChange={(e) => setLinkSize(e.target.value as "short" | "long")}
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <option value="short">Short (Half Width)</option>
                      <option value="long">Long (Full Width)</option>
                    </select>
                  </div>

                  <div className="mb-4">
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">Color Theme</label>
                    <select 
                      value={linkColor} 
                      onChange={(e) => setLinkColor(e.target.value)}
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {AVAILABLE_COLORS.map(c => <option key={c.class} value={c.class}>{c.name}</option>)}
                    </select>
                  </div>
                  
                  <div className="mb-4">
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">Icon</label>
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-3 border border-border rounded-lg bg-background/50">
                      {AVAILABLE_ICONS.map(i => {
                        const IconComponent = IconMap[i] || LinkIcon;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setLinkIcon(i)}
                            className={`p-2 rounded-md flex items-center gap-2 transition-all border ${
                              linkIcon === i 
                                ? "bg-primary border-primary text-primary-foreground" 
                                : "bg-card border-transparent hover:border-border text-muted-foreground"
                            }`}
                            title={i}
                          >
                            <IconComponent className="h-4 w-4 shrink-0" />
                            <span className="text-xs truncate max-w-[100px]">{i}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <AdminButton onClick={() => void saveLink(section)}>Save Link</AdminButton>
                    <AdminButton variant="ghost" onClick={() => setEditingLinkForSection(null)}>Cancel</AdminButton>
                  </div>
                </div>
              ) : (
                <AdminButton variant="ghost" onClick={() => openLinkEditor(section.id)}>
                  <Plus className="h-4 w-4" /> Add Link
                </AdminButton>
              )}
            </Card>
          ))
        )}
      </div>
    </Panel>
  );
}
