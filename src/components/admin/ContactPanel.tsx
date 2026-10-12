"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  Save,
  Mail,
  Phone,
  MessageSquare,
  Send,
  Trash2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  Filter,
  Eye,
  X,
  Share2,
  Globe,
  Building,
  AtSign,
  HelpCircle,
  AlertCircle,
  CheckCheck,
  RefreshCw,
  ImageIcon,
} from "lucide-react";
import { dbWrite, useContactMessages, useSiteConfig } from "@/lib/db";
import type { ContactConfig, ContactMessage } from "@/lib/types";
import { AdminButton, Card, Panel } from "./ui";

function FormField({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      {description && (
        <p className="text-[11px] text-muted-foreground/80">{description}</p>
      )}
      {children}
    </div>
  );
}

export function ContactPanel() {
  const { config } = useSiteConfig();
  const { messages, loading: messagesLoading } = useContactMessages();

  const [activeTab, setActiveTab] = useState<"inbox" | "settings">("inbox");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Contact settings draft state
  const [contactForm, setContactForm] = useState<ContactConfig>({
    title: "",
    email: "",
    phone: "",
    whatsapp: "",
    facebook: "",
    telegram: "",
    instagram: "",
    linkedin: "",
    github: "",
    address: "",
    receiveEmail: "",
  });

  // Inbox filters and search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "unread" | "read">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty && config.contact) {
      setContactForm({
        title: config.contact.title || "",
        email: config.contact.email || "",
        phone: config.contact.phone || "",
        whatsapp: config.contact.whatsapp || "",
        facebook: config.contact.facebook || "",
        telegram: config.contact.telegram || "",
        instagram: config.contact.instagram || "",
        linkedin: config.contact.linkedin || "",
        github: config.contact.github || "",
        address: config.contact.address || "",
        receiveEmail: config.contact.receiveEmail || "",
      });
    }
  }, [config, dirty]);

  const handleFieldChange = (key: keyof ContactConfig, value: string) => {
    setDirty(true);
    setContactForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await dbWrite.setSiteSection("contact", contactForm);
      setDirty(false);
      toast.success("Contact & Social Media settings saved successfully!");
    } catch {
      toast.error("Failed to save contact settings.");
    } finally {
      setSaving(false);
    }
  };

  // Filter messages
  const filteredMessages = useMemo(() => {
    return messages.filter((msg) => {
      // Status filter
      if (statusFilter === "unread" && msg.read) return false;
      if (statusFilter === "read" && !msg.read) return false;

      // Category filter
      if (categoryFilter !== "all" && msg.category !== categoryFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = msg.name?.toLowerCase().includes(query);
        const matchesEmail = msg.email?.toLowerCase().includes(query);
        const matchesPhone = msg.phone?.toLowerCase().includes(query);
        const matchesSubject = msg.subject?.toLowerCase().includes(query);
        const matchesMessage = msg.message?.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesPhone && !matchesSubject && !matchesMessage) {
          return false;
        }
      }

      return true;
    });
  }, [messages, statusFilter, categoryFilter, searchQuery]);

  const unreadCount = useMemo(() => {
    return messages.filter((m) => !m.read).length;
  }, [messages]);

  const handleToggleRead = async (msg: ContactMessage, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await dbWrite.markContactMessageRead(msg.id, !msg.read);
      if (selectedMessage?.id === msg.id) {
        setSelectedMessage({ ...selectedMessage, read: !msg.read });
      }
      toast.success(msg.read ? "Marked as unread" : "Marked as read");
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDeleteMessage = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm("Are you sure you want to delete this message?")) return;

    try {
      await dbWrite.deleteContactMessage(id);
      if (selectedMessage?.id === id) {
        setSelectedMessage(null);
      }
      toast.success("Message deleted");
    } catch {
      toast.error("Failed to delete message");
    }
  };

  return (
    <Panel
      title="Contact & Inbox"
      description="Manage received form submissions, feedback, contact details, and all social media channels."
      actions={
        activeTab === "settings" ? (
          <AdminButton onClick={() => void handleSaveSettings()} disabled={!dirty || saving}>
            <Save className="h-4 w-4 mr-1.5" />
            {saving ? "Saving..." : "Save Changes"}
          </AdminButton>
        ) : undefined
      }
    >
      {/* Sub-tab Switcher */}
      <div className="flex border-b border-border mb-6">
        <button
          type="button"
          onClick={() => setActiveTab("inbox")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all ${
            activeTab === "inbox"
              ? "border-primary text-primary bg-primary/5"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/40"
          }`}
        >
          <Mail className="h-4 w-4" />
          <span>Form Submissions</span>
          {unreadCount > 0 && (
            <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full bg-primary text-primary-foreground">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all ${
            activeTab === "settings"
              ? "border-primary text-primary bg-primary/5"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/40"
          }`}
        >
          <Share2 className="h-4 w-4" />
          <span>Contact Info & Socials</span>
          {dirty && (
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
          )}
        </button>
      </div>

      {activeTab === "inbox" ? (
        <div className="space-y-6">
          {/* Top Filter and Search Bar */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search messages by name, email, subject..."
                className="w-full rounded-xl border border-border bg-card pl-9 pr-4 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Status filter */}
              <div className="flex items-center rounded-lg border border-border bg-card p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={`px-3 py-1 rounded-md transition-all ${
                    statusFilter === "all" ? "bg-primary text-primary-foreground font-semibold shadow-xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All ({messages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("unread")}
                  className={`px-3 py-1 rounded-md transition-all ${
                    statusFilter === "unread" ? "bg-primary text-primary-foreground font-semibold shadow-xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Unread ({unreadCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("read")}
                  className={`px-3 py-1 rounded-md transition-all ${
                    statusFilter === "read" ? "bg-primary text-primary-foreground font-semibold shadow-xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Read ({messages.length - unreadCount})
                </button>
              </div>

              {/* Category filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Categories</option>
                <option value="general">General Inquiry</option>
                <option value="feedback">Feedback & Suggestion</option>
                <option value="routine">Routine Issue</option>
                <option value="bug">Bug Report</option>
                <option value="partnership">Collaboration</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          {/* Messages Layout: Master-Detail on Desktop */}
          {messagesLoading ? (
            <div className="flex flex-col items-center justify-center p-12 text-muted-foreground">
              <RefreshCw className="h-6 w-6 animate-spin mb-2" />
              <p className="text-sm">Loading messages...</p>
            </div>
          ) : filteredMessages.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Mail className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-foreground">No messages found</h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                  ? "No messages matched your active search and filter criteria."
                  : "When students or visitors submit inquiries from /contact, they will appear right here."}
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Message List Column */}
              <div className="lg:col-span-5 space-y-2.5 max-h-[750px] overflow-y-auto pr-1">
                {filteredMessages.map((msg) => {
                  const isSelected = selectedMessage?.id === msg.id;
                  const dateStr = new Date(msg.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={msg.id}
                      onClick={() => {
                        setSelectedMessage(msg);
                        if (!msg.read) {
                          void dbWrite.markContactMessageRead(msg.id, true);
                        }
                      }}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/30"
                          : !msg.read
                          ? "border-primary/40 bg-card font-medium shadow-xs hover:border-primary/60"
                          : "border-border bg-card/60 hover:bg-card hover:border-border/80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {!msg.read && (
                            <span className="h-2 w-2 rounded-full bg-primary shrink-0" title="Unread" />
                          )}
                          <span className={`text-sm truncate ${!msg.read ? "font-bold text-foreground" : "font-medium text-foreground/90"}`}>
                            {msg.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground shrink-0">{dateStr}</span>
                      </div>

                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                          msg.category === "bug"
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25"
                            : "bg-secondary text-secondary-foreground"
                        }`}>
                          {msg.category === "bug" ? "🐛 Bug Report" : msg.category || "General"}
                        </span>
                        {msg.imageUrl && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-primary/10 text-primary font-medium">
                            <ImageIcon className="h-3 w-3" />
                            Image
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-foreground truncate mb-1">
                        {msg.subject || "(No Subject)"}
                      </p>

                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {msg.message}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Message Details Preview Column */}
              <div className="lg:col-span-7">
                {selectedMessage ? (
                  <Card className="p-6 sticky top-20 border-border shadow-sm space-y-6">
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-border">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-foreground">
                            {selectedMessage.subject || "(No Subject)"}
                          </h3>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            selectedMessage.category === "bug"
                              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25"
                              : "bg-secondary text-secondary-foreground"
                          }`}>
                            {selectedMessage.category === "bug" ? "🐛 Bug Report" : selectedMessage.category || "General"}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Received on{" "}
                          {new Date(selectedMessage.createdAt).toLocaleString("en-US", {
                            dateStyle: "full",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => handleToggleRead(selectedMessage, e)}
                          title={selectedMessage.read ? "Mark as Unread" : "Mark as Read"}
                          className="p-2 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
                        >
                          {selectedMessage.read ? (
                            <Clock className="h-4 w-4" />
                          ) : (
                            <CheckCheck className="h-4 w-4 text-emerald-500" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteMessage(selectedMessage.id, e)}
                          title="Delete Message"
                          className="p-2 rounded-lg border border-border bg-card text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Sender Info Badge */}
                    <div className="rounded-xl bg-secondary/50 p-4 border border-border/60 flex flex-wrap gap-4 items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <span>{selectedMessage.name}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          {selectedMessage.email && (
                            <a
                              href={`mailto:${selectedMessage.email}`}
                              className="inline-flex items-center gap-1 hover:text-primary hover:underline"
                            >
                              <Mail className="h-3 w-3" />
                              <span>{selectedMessage.email}</span>
                            </a>
                          )}
                          {selectedMessage.phone && (
                            <a
                              href={`tel:${selectedMessage.phone}`}
                              className="inline-flex items-center gap-1 hover:text-primary hover:underline"
                            >
                              <Phone className="h-3 w-3" />
                              <span>{selectedMessage.phone}</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {selectedMessage.email && (
                        <a
                          href={`mailto:${selectedMessage.email}?subject=Re: ${encodeURIComponent(
                            selectedMessage.subject || "Your message to DIUSync"
                          )}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Reply via Email</span>
                        </a>
                      )}
                    </div>

                    {/* Message Body */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Message Content
                      </h4>
                      <div className="rounded-xl bg-card border border-border p-4 text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                        {selectedMessage.message}
                      </div>
                    </div>

                    {/* Attached Image / Screenshot */}
                    {selectedMessage.imageUrl && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <ImageIcon className="h-3.5 w-3.5" />
                            Attached Screenshot / Image
                          </h4>
                          <a
                            href={selectedMessage.imageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
                          >
                            <span>Open original</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        <div
                          onClick={() => setPreviewImage(selectedMessage.imageUrl || null)}
                          className="group relative cursor-pointer overflow-hidden rounded-xl border border-border bg-black/5 dark:bg-white/5 max-h-[300px] flex items-center justify-center"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={selectedMessage.imageUrl}
                            alt="Screenshot attached by user"
                            className="max-h-[300px] w-auto object-contain transition-transform group-hover:scale-[1.02]"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1.5">
                            <Eye className="h-4 w-4" />
                            Click to Enlarge
                          </div>
                        </div>
                      </div>
                    )}
                  </Card>
                ) : (
                  <Card className="p-12 text-center border-dashed">
                    <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-semibold text-foreground">Select a message</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Click on any message from the list to view its full details, attached screenshot, and reply options.
                    </p>
                  </Card>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Settings Sub-Tab: Contact Info & Socials */
        <div className="max-w-4xl space-y-6">
          <Card className="p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-foreground">General Contact Configuration</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Set headline copy and where new contact submission notices should be forwarded.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Public Page Headline / Subtitle"
                description="Short tagline displayed under Contact Us on the public page."
              >
                <input
                  type="text"
                  value={contactForm.title}
                  onChange={(e) => handleFieldChange("title", e.target.value)}
                  placeholder="Have questions, feedback, or found a routine issue? Reach out!"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </FormField>

              <FormField
                label="Forward Submissions Email"
                description="Where copies/replies of form entries should be routed."
              >
                <input
                  type="email"
                  value={contactForm.receiveEmail}
                  onChange={(e) => handleFieldChange("receiveEmail", e.target.value)}
                  placeholder="your-personal-or-team-email@gmail.com"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </FormField>
            </div>
          </Card>

          <Card className="p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-foreground">Direct Contact Channels</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Displayed as direct contact badges alongside the form on the /contact page.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Direct Public Email Address"
                description="Publicly displayed email for students to contact."
              >
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => handleFieldChange("email", e.target.value)}
                    placeholder="e.g. contact@example.com"
                    className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </FormField>

              <FormField
                label="Helpline / Contact Phone"
                description="Phone or hotline number."
              >
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={contactForm.phone}
                    onChange={(e) => handleFieldChange("phone", e.target.value)}
                    placeholder="+880 1XXXXXXXXX"
                    className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </FormField>

              <div className="md:col-span-2">
                <FormField
                  label="Office / Campus Location"
                  description="Physical address or campus desk."
                >
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={contactForm.address}
                      onChange={(e) => handleFieldChange("address", e.target.value)}
                      placeholder="Daffodil Smart City, Ashulia, Dhaka"
                      className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </FormField>
              </div>
            </div>
          </Card>

          <Card className="p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-foreground">Social Media & Messaging Platforms</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Add links or usernames for all your social platforms. Each active link will be highlighted on /contact.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* WhatsApp */}
              <FormField
                label="WhatsApp (Number or Link)"
                description="e.g. +8801700000000 or https://wa.me/8801700000000"
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-500">
                    WA
                  </span>
                  <input
                    type="text"
                    value={contactForm.whatsapp}
                    onChange={(e) => handleFieldChange("whatsapp", e.target.value)}
                    placeholder="+880 1XXXXXXXXX or https://wa.me/..."
                    className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </FormField>

              {/* Telegram */}
              <FormField
                label="Telegram (Username or Channel Link)"
                description="e.g. @diusync or https://t.me/diusync"
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-sky-500">
                    TG
                  </span>
                  <input
                    type="text"
                    value={contactForm.telegram}
                    onChange={(e) => handleFieldChange("telegram", e.target.value)}
                    placeholder="@username or https://t.me/..."
                    className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </FormField>

              {/* Facebook */}
              <FormField
                label="Facebook Page / Group"
                description="Full URL to your FB page or group."
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-600">
                    FB
                  </span>
                  <input
                    type="url"
                    value={contactForm.facebook}
                    onChange={(e) => handleFieldChange("facebook", e.target.value)}
                    placeholder="https://facebook.com/..."
                    className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </FormField>

              {/* Instagram */}
              <FormField
                label="Instagram Profile"
                description="Full URL or username."
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-pink-500">
                    IG
                  </span>
                  <input
                    type="text"
                    value={contactForm.instagram}
                    onChange={(e) => handleFieldChange("instagram", e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </FormField>

              {/* LinkedIn */}
              <FormField
                label="LinkedIn Page / Profile"
                description="Full URL to LinkedIn page."
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-700">
                    IN
                  </span>
                  <input
                    type="url"
                    value={contactForm.linkedin}
                    onChange={(e) => handleFieldChange("linkedin", e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </FormField>

              {/* GitHub */}
              <FormField
                label="GitHub Organization / Repo"
                description="Full URL to GitHub repository or organization."
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-foreground">
                    GH
                  </span>
                  <input
                    type="url"
                    value={contactForm.github}
                    onChange={(e) => handleFieldChange("github", e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full rounded-xl border border-border bg-card pl-9 pr-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </FormField>
            </div>
          </Card>

          {/* Bottom Save Action */}
          <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">
              {dirty ? "You have unsaved changes." : "All changes are up to date."}
            </span>
            <AdminButton onClick={() => void handleSaveSettings()} disabled={!dirty || saving}>
              <Save className="h-4 w-4 mr-1.5" />
              {saving ? "Saving..." : "Save Changes"}
            </AdminButton>
          </div>
        </div>
      )}

      {/* Lightbox Image Preview Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-card border border-border shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImage}
              alt="Attached preview"
              className="max-h-[85vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </Panel>
  );
}
