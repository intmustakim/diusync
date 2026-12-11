"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  Save,
  Mail,
  Phone,
  MessageSquare,
  Trash2,
  Clock,
  ExternalLink,
  Search,
  X,
  Share2,
  Globe,
  Building,
  AtSign,
  AlertTriangle,
  CheckCheck,
  ImageIcon,
  ChevronDown,
  Eye,
  Check,
  Loader2,
} from "lucide-react";
import { dbWrite, useContactMessages, useSiteConfig } from "@/lib/db";
import type { ContactConfig, ContactMessage } from "@/lib/types";

function getAvatarInitials(name?: string): string {
  if (!name) return "US";
  const cleaned = name.replace(/^(mr|ms|mrs|dr|prof|professor|md)\.?\s+/i, "");
  const parts = cleaned.trim().split(/\s+/).slice(0, 2);
  const initials = parts.map((w) => w.charAt(0)).join("").toUpperCase();
  return initials || "US";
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

  // Deletion confirm timer
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Pagination
  const [shown, setShown] = useState(25);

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
      if (statusFilter === "unread" && msg.read) return false;
      if (statusFilter === "read" && !msg.read) return false;
      if (categoryFilter !== "all" && msg.category !== categoryFilter) return false;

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

  const bugReportsCount = useMemo(() => {
    return messages.filter((m) => m.category === "bug").length;
  }, [messages]);

  const visibleList = useMemo(() => {
    return filteredMessages.slice(0, shown);
  }, [filteredMessages, shown]);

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
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      setTimeout(() => setConfirmDeleteId(null), 3000);
      return;
    }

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
    <>
      <h1>Contact &amp; Inbox</h1>
      <p className="lead">
        Manage received form submissions, user feedback inquiries, and official contact credentials.
      </p>

      {/* Pill chip navigation */}
      <div className="diu-dash-ch" style={{ margin: "22px 0 26px" }}>
        <button
          type="button"
          aria-pressed={activeTab === "inbox"}
          className={activeTab === "inbox" ? "active" : ""}
          onClick={() => setActiveTab("inbox")}
        >
          Form submissions ({messages.length}) {unreadCount > 0 && `• ${unreadCount} unread`}
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "settings"}
          className={activeTab === "settings" ? "active" : ""}
          onClick={() => setActiveTab("settings")}
        >
          Contact info &amp; socials {dirty && "• unsaved"}
        </button>
      </div>

      {activeTab === "inbox" ? (
        <div className="diu-fac-lay">
          {/* Left Side: Summary & Filters */}
          <div className="diu-fac-side">
            <section className="diu-fac-cd">
              <span className="diu-fac-ic2">
                <Mail className="w-5 h-5" />
              </span>
              <h2>Inbox metrics</h2>
              <p className="diu-fac-d">
                Real-time count of public inquiries received from the student contact portal.
              </p>

              <div className="space-y-3 mt-4">
                <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--sub)] font-semibold text-sm">
                  <span>Total submissions</span>
                  <span className="font-bold">{messages.length}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--sub)] font-semibold text-sm">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Unread messages
                  </span>
                  <span className="font-bold text-emerald-500">{unreadCount}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--sub)] font-semibold text-sm">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    Bug reports
                  </span>
                  <span className="font-bold text-rose-500">{bugReportsCount}</span>
                </div>
              </div>

              <div className="diu-fac-fg mt-4">
                <label>Filter by status</label>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  <button
                    type="button"
                    className={`diu-fac-bt text-xs ${statusFilter === "all" ? "p" : ""}`}
                    onClick={() => setStatusFilter("all")}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    className={`diu-fac-bt text-xs ${statusFilter === "unread" ? "p" : ""}`}
                    onClick={() => setStatusFilter("unread")}
                  >
                    Unread ({unreadCount})
                  </button>
                  <button
                    type="button"
                    className={`diu-fac-bt text-xs ${statusFilter === "read" ? "p" : ""}`}
                    onClick={() => setStatusFilter("read")}
                  >
                    Read
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Right Section: Messages List */}
          <section className="diu-fac-cd" id="lst">
            {/* Toolbar */}
            <div className="diu-fac-tb">
              <label className="diu-fac-sf">
                <Search />
                <input
                  id="fq"
                  type="search"
                  placeholder="Search sender name, email, or subject..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShown(25);
                  }}
                />
              </label>
              <div className="diu-fac-sw">
                <select
                  className="diu-fac-sl"
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setShown(25);
                  }}
                >
                  <option value="all">All categories</option>
                  <option value="general">General inquiry</option>
                  <option value="feedback">Feedback &amp; suggestion</option>
                  <option value="routine">Routine issue</option>
                  <option value="bug">Bug report</option>
                  <option value="partnership">Collaboration</option>
                  <option value="other">Other</option>
                </select>
                <ChevronDown />
              </div>
            </div>

            {/* Table Header */}
            <div className="diu-fac-lh" style={{ gridTemplateColumns: "minmax(0, 1fr) 140px 100px 140px" }}>
              <span>Sender &amp; message</span>
              <span>Category</span>
              <span>Date</span>
              <span style={{ textAlign: "right" }}>Actions</span>
            </div>

            {/* Rows */}
            <div id="rows">
              {messagesLoading ? (
                <div className="diu-fac-em">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground mb-2" />
                  <p>Loading messages...</p>
                </div>
              ) : filteredMessages.length === 0 ? (
                <div className="diu-fac-em">
                  <b>No messages found</b>
                  {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                    ? "Try adjusting your search or category filter."
                    : "When users submit inquiries from /contact, they will appear here."}
                </div>
              ) : (
                visibleList.map((msg) => {
                  const avatar = getAvatarInitials(msg.name);
                  const isBug = msg.category === "bug";
                  const dateStr = new Date(msg.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  });

                  return (
                    <div
                      key={msg.id}
                      className={`diu-fac-row ${!msg.read ? "sel" : ""}`}
                      style={{
                        gridTemplateColumns: "minmax(0, 1fr) 140px 100px 140px",
                        "--dc": isBug ? "#e11d48" : "#2563eb",
                      } as React.CSSProperties}
                    >
                      <div className="diu-fac-pn cursor-pointer" onClick={() => setSelectedMessage(msg)}>
                        <span className="diu-fac-av">{avatar}</span>
                        <div>
                          <b>
                            {msg.name}
                            {!msg.read && (
                              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ml-1" title="Unread" />
                            )}
                            <span className={`diu-fac-des ${isBug ? "wn" : ""}`}>
                              {isBug ? "Bug report" : msg.category || "General"}
                            </span>
                            {msg.imageUrl && (
                              <span className="diu-fac-des" title="Has attachment">
                                <ImageIcon className="w-3 h-3 inline mr-1" /> Image
                              </span>
                            )}
                          </b>
                          <small>
                            <span className="font-semibold text-foreground">{msg.subject || "(No Subject)"}</span>
                            {" — "}
                            {msg.message}
                          </small>
                        </div>
                      </div>

                      <span className="diu-fac-ini" style={{ textTransform: "capitalize" }}>
                        {msg.category || "general"}
                      </span>

                      <span className="diu-fac-dp">
                        <i></i>
                        {dateStr}
                      </span>

                      <div className="diu-fac-rm">
                        <div className="diu-fac-ac2">
                          <button
                            type="button"
                            className="diu-fac-rb"
                            onClick={() => setSelectedMessage(msg)}
                            title="View details"
                          >
                            <Eye className="w-4 h-4" /> View
                          </button>
                          <button
                            type="button"
                            className={`diu-fac-rb rd ${confirmDeleteId === msg.id ? "cf" : ""}`}
                            onClick={(e) => handleDeleteMessage(msg.id, e)}
                            title="Delete message"
                          >
                            <Trash2 className="w-4 h-4" />
                            {confirmDeleteId === msg.id ? "Confirm" : ""}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Show more button */}
            {filteredMessages.length > shown && (
              <button
                type="button"
                className="diu-fac-bt diu-fac-mr"
                onClick={() => setShown((prev) => prev + 25)}
              >
                Show {Math.min(25, filteredMessages.length - shown)} more
              </button>
            )}
          </section>
        </div>
      ) : (
        /* Settings Tab */
        <div className="diu-fac-lay">
          <div className="diu-fac-side">
            <section className="diu-fac-cd">
              <span className="diu-fac-ic2">
                <Share2 className="w-5 h-5" />
              </span>
              <h2>Public credentials</h2>
              <p className="diu-fac-d">
                These contact channels and official links are displayed across the DIU Sync footer and contact page.
              </p>
              <button
                type="button"
                className="diu-fac-bt p w mt-4"
                disabled={!dirty || saving}
                onClick={handleSaveSettings}
              >
                {saving ? "Saving..." : "Save settings"}
              </button>
            </section>
          </div>

          <section className="diu-fac-cd">
            <h2>Official contact details</h2>
            <p className="diu-fac-d mb-6">Update official contact emails, support phones, and notifications.</p>

            <div className="diu-fac-g2">
              <div className="diu-fac-fg full">
                <label>Page Title</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.title}
                  onChange={(e) => handleFieldChange("title", e.target.value)}
                  placeholder="e.g. Get in touch with DIU Sync"
                />
              </div>

              <div className="diu-fac-fg">
                <label>Public Support Email</label>
                <input
                  className="diu-fac-in"
                  type="email"
                  value={contactForm.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  placeholder="support@diusync.com"
                />
              </div>

              <div className="diu-fac-fg">
                <label>Notification Recipient Email</label>
                <input
                  className="diu-fac-in"
                  type="email"
                  value={contactForm.receiveEmail}
                  onChange={(e) => handleFieldChange("receiveEmail", e.target.value)}
                  placeholder="admin@diusync.com"
                />
              </div>

              <div className="diu-fac-fg">
                <label>Official Phone Number</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  placeholder="+880 1700 000000"
                />
              </div>

              <div className="diu-fac-fg">
                <label>WhatsApp Number / Username / Link</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.whatsapp}
                  onChange={(e) => handleFieldChange("whatsapp", e.target.value)}
                  placeholder="+880 1700 000000 or username"
                />
              </div>

              <div className="diu-fac-fg full">
                <label>Campus Physical Address</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.address}
                  onChange={(e) => handleFieldChange("address", e.target.value)}
                  placeholder="Daffodil Smart City, Ashulia, Dhaka"
                />
              </div>
            </div>

            <h2 className="mt-8 pt-6 border-t border-[var(--bd)]">Social media links</h2>
            <p className="diu-fac-d mb-6">Direct links to official student channels and community groups.</p>

            <div className="diu-fac-g2">
              <div className="diu-fac-fg">
                <label>Facebook Page / Group</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.facebook}
                  onChange={(e) => handleFieldChange("facebook", e.target.value)}
                  placeholder="https://facebook.com/..."
                />
              </div>

              <div className="diu-fac-fg">
                <label>Telegram Channel</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.telegram}
                  onChange={(e) => handleFieldChange("telegram", e.target.value)}
                  placeholder="https://t.me/..."
                />
              </div>

              <div className="diu-fac-fg">
                <label>Instagram Profile</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.instagram}
                  onChange={(e) => handleFieldChange("instagram", e.target.value)}
                  placeholder="https://instagram.com/..."
                />
              </div>

              <div className="diu-fac-fg">
                <label>LinkedIn Page</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.linkedin}
                  onChange={(e) => handleFieldChange("linkedin", e.target.value)}
                  placeholder="https://linkedin.com/company/..."
                />
              </div>

              <div className="diu-fac-fg full">
                <label>GitHub Repository / Organization</label>
                <input
                  className="diu-fac-in"
                  value={contactForm.github}
                  onChange={(e) => handleFieldChange("github", e.target.value)}
                  placeholder="https://github.com/..."
                />
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[var(--bd)] flex justify-end">
              <button
                type="button"
                className="diu-fac-bt p"
                disabled={!dirty || saving}
                onClick={handleSaveSettings}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Message Viewer Modal */}
      {selectedMessage && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMessage(null);
          }}
        >
          <div
            className="diu-modal-box max-w-xl animate-in fade-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="diu-modal-header">
              <div className="min-w-0 pr-2">
                <h3 className="text-base font-bold text-[var(--fg)] truncate">
                  {selectedMessage.subject || "(No Subject)"}
                </h3>
                <p className="text-xs text-[var(--mut)] mt-0.5">
                  Received on {new Date(selectedMessage.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  className="diu-fac-rb"
                  onClick={() => handleToggleRead(selectedMessage)}
                >
                  {selectedMessage.read ? "Mark as unread" : "Mark as read"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMessage(null)}
                  className="w-8 h-8 rounded-full border border-[var(--bd)] flex items-center justify-center text-[var(--mut)] hover:text-[var(--fg)] transition-colors"
                  title="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="diu-modal-body space-y-4">
              <div className="p-4 rounded-xl bg-[var(--sub)] space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--mut)]">Sender</span>
                  <span className="font-bold">{selectedMessage.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--mut)]">Email</span>
                  <a href={`mailto:${selectedMessage.email}`} className="font-semibold text-primary underline">
                    {selectedMessage.email}
                  </a>
                </div>
                {selectedMessage.phone && (
                  <div className="flex justify-between">
                    <span className="text-[var(--mut)]">Phone</span>
                    <a href={`tel:${selectedMessage.phone}`} className="font-semibold text-primary">
                      {selectedMessage.phone}
                    </a>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[var(--mut)]">Category</span>
                  <span className="font-bold uppercase tracking-wider text-xs">
                    {selectedMessage.category || "General"}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[var(--bd)] text-sm leading-relaxed whitespace-pre-wrap">
                {selectedMessage.message}
              </div>

              {selectedMessage.imageUrl && (
                <div className="mt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-2">
                    Attached screenshot
                  </h4>
                  <div
                    className="relative h-48 w-full rounded-xl overflow-hidden border border-[var(--bd)] cursor-pointer"
                    onClick={() => setPreviewImage(selectedMessage.imageUrl || null)}
                  >
                    <Image
                      src={selectedMessage.imageUrl}
                      alt="Message attachment"
                      fill
                      className="object-contain bg-black/10"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="diu-modal-footer">
              <button
                type="button"
                className="diu-fac-bt"
                onClick={() => setSelectedMessage(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="diu-fac-bt rd"
                style={{ background: "#d1242f", color: "#fff" }}
                onClick={(e) => {
                  handleDeleteMessage(selectedMessage.id, e);
                  setSelectedMessage(null);
                }}
              >
                Delete message
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Attached Image */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] w-full h-full">
            <Image
              src={previewImage}
              alt="Enlarged attachment"
              fill
              className="object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
